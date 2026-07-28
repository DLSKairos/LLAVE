import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Contract,
  ContractStatus,
  IpcRecord,
  NotificationChannel,
  Prisma,
  Property,
  PropertyStatus,
  ServiceMode,
  ServiceUnit,
  User,
  UserRole,
} from '@prisma/client';
import { formatCurrency } from '@llave/shared';
import { createHash, randomUUID } from 'crypto';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CONTRACT_TIMELINE_EVENT_TYPES } from '../common/constants/contract-timeline.constants';
import { ACTIVE_CONTRACT_STATUSES } from '../common/constants/contract.constants';
import {
  NOTIFICATION_RELATED_ENTITIES,
  NOTIFICATION_TYPES,
} from '../common/constants/notification.constants';
import { AppConfig } from '../config/configuration';
import { IpcService } from '../ipc/ipc.service';
import { MailService } from '../notifications/mail/mail.service';
import { contractSentTemplate } from '../notifications/mail/templates/contract-sent.template';
import { contractSignedTemplate } from '../notifications/mail/templates/contract-signed.template';
import { contractTerminatedTemplate } from '../notifications/mail/templates/contract-terminated.template';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { TimelineService } from '../timeline/timeline.service';
import { AiService, GenerateContractInput } from '../ai/ai.service';
import { ContractPdfService } from './contracts-pdf.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { CreateServiceUnitDto } from './dto/create-service-unit.dto';
import { ListContractsQueryDto } from './dto/list-contracts-query.dto';
import { RenewContractDto } from './dto/renew-contract.dto';
import { SignContractDto } from './dto/sign-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';

export type ContractWithProperty = Contract & { property: Property };

export interface PaginatedContracts {
  items: Contract[];
  total: number;
  page: number;
  limit: number;
}

/** Resultado de `ContractsService.renew` (Bloque 11): el nuevo contrato DRAFT + una advertencia opcional. */
export interface RenewContractResult {
  contract: Contract;
  /**
   * Presente cuando el porcentaje efectivamente aplicado supera el IPC
   * configurado/consultado (Ley 820 de 2003: tope del 100% del IPC del año
   * calendario anterior) o cuando no hay ningún IPC disponible para calcular
   * el reajuste automáticamente. Nunca bloquea la operación — es informativo
   * para que el arrendador revise el valor.
   */
  warning?: string;
}

/** Datos para crear el `IpcRecord` de una renovación, ver `resolveRenewalCanon`. */
interface IpcRecordInput {
  year: number;
  percentage: number;
  previousCanon: number;
  newCanon: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

/** Estados en los que EL ARRENDADOR (o staff en su nombre) puede firmar sin activar el contrato aún. */
const LANDLORD_PRE_SIGN_STATUSES: readonly ContractStatus[] = [
  ContractStatus.DRAFT,
  ContractStatus.SENT,
];

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
    private readonly timelineService: TimelineService,
    private readonly mailService: MailService,
    private readonly notificationsService: NotificationsService,
    private readonly storageService: StorageService,
    private readonly pdfService: ContractPdfService,
    private readonly ipcService: IpcService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  /**
   * POST /api/contracts — [LANDLORD, AGENCY_ADMIN, AGENT]. Ownership del
   * inmueble con el mismo criterio que `PropertiesService.canManage`.
   * Genera `contractText` con `AiService.generateContract` (prompt exacto
   * de la sección 9.3). Estado inicial: DRAFT.
   *
   * Un inmueble con `serviceMode: SINGLE` (sección 5) no debe tener otro
   * contrato en un estado "activo" (SENT, SIGNED_BY_TENANT, ACTIVE,
   * EXPIRING_SOON) — 409 si lo tiene, porque representa una sola relación
   * arrendador-arrendatario a la vez. Para `INDEPENDENT`/`SHARED_PERSONS`
   * (Bloque 9) esta restricción NO aplica: esos modos existen precisamente
   * para modelar varios contratos activos simultáneos sobre el mismo
   * inmueble (varias habitaciones/unidades, cada una con su propio
   * arrendatario) — `ServiceBillsService.split` reparte un recibo entre
   * exactamente esos contratos activos concurrentes.
   */
  async create(requester: AuthenticatedUser, dto: CreateContractDto): Promise<Contract> {
    const property = await this.findPropertyOrFail(dto.propertyId);

    if (!this.canManageProperty(requester, property)) {
      throw new ForbiddenException('No tienes permiso para crear contratos sobre este inmueble');
    }

    const tenant = await this.findTenantOrFail(dto.tenantId);
    this.assertValidDateRange(dto.startDate, dto.endDate);

    const activeContract =
      property.serviceMode === ServiceMode.SINGLE
        ? await this.prisma.contract.findFirst({
            where: { propertyId: property.id, status: { in: [...ACTIVE_CONTRACT_STATUSES] } },
            select: { id: true },
          })
        : null;

    if (activeContract) {
      throw new ConflictException(
        'Este inmueble ya tiene un contrato activo. Termina o espera a que expire antes de crear uno nuevo',
      );
    }

    const landlord = await this.prisma.user.findUniqueOrThrow({
      where: { id: property.landlordId },
    });

    const depositAmount = dto.depositAmount ?? 0;
    const depositRequired = dto.depositRequired ?? true;

    const contractText = await this.aiService.generateContract(
      this.buildAiInput({
        landlord,
        tenant,
        property,
        canon: dto.canon,
        startDate: dto.startDate,
        endDate: dto.endDate,
        depositAmount,
        depositRequired,
        specialConditions: dto.specialConditions,
      }),
    );

    const contract = await this.prisma.contract.create({
      data: {
        propertyId: property.id,
        landlordId: property.landlordId,
        tenantId: tenant.id,
        canon: dto.canon,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        depositAmount,
        depositRequired,
        specialConditions: dto.specialConditions,
        contractText,
      },
    });

    await this.timelineService.record({
      propertyId: property.id,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_CREATED,
      title: 'Contrato creado',
      description: `Se creó un contrato en borrador para ${tenant.name}`,
      metadata: { contractId: contract.id },
    });

    return contract;
  }

  /**
   * GET /api/contracts — listado por rol (sección 6): LANDLORD los propios,
   * TENANT los propios, AGENCY_ADMIN los de su agencia, AGENT los de su
   * agencia que él mismo gestiona (mismo criterio que `PropertiesService`).
   */
  async findMany(
    requester: AuthenticatedUser,
    query: ListContractsQueryDto,
  ): Promise<PaginatedContracts> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const where: Prisma.ContractWhereInput = {
      ...this.buildRoleWhere(requester),
      ...(query.status ? { status: query.status } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.contract.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.contract.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  /** GET /api/contracts/:id — detalle con ownership (landlord, tenant o staff de agencia). */
  async findOne(requester: AuthenticatedUser, id: string): Promise<ContractWithProperty> {
    const contract = await this.findContractOrFail(id);

    if (!this.canView(requester, contract)) {
      throw new ForbiddenException('No tienes permiso para ver este contrato');
    }

    return contract;
  }

  /**
   * PATCH /api/contracts/:id — solo permitido en DRAFT (409 en cualquier
   * otro estado). Si no se envía `contractText` explícito pero cambian
   * otros datos, se regenera el texto con IA para mantenerlo consistente
   * (decisión documentada en `UpdateContractDto`).
   */
  async update(
    requester: AuthenticatedUser,
    id: string,
    dto: UpdateContractDto,
  ): Promise<Contract> {
    const contract = await this.findContractOrFail(id);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException('No tienes permiso para actualizar este contrato');
    }

    if (contract.status !== ContractStatus.DRAFT) {
      throw new ConflictException('Solo puedes editar el contrato mientras esté en borrador');
    }

    const startDateIso = dto.startDate ?? contract.startDate.toISOString();
    const endDateIso = dto.endDate ?? contract.endDate.toISOString();
    this.assertValidDateRange(startDateIso, endDateIso);

    const dataChanged =
      dto.canon !== undefined ||
      dto.startDate !== undefined ||
      dto.endDate !== undefined ||
      dto.depositAmount !== undefined ||
      dto.depositRequired !== undefined ||
      dto.specialConditions !== undefined;

    let contractText = dto.contractText;

    if (contractText === undefined && dataChanged) {
      const [landlord, tenant] = await Promise.all([
        this.prisma.user.findUniqueOrThrow({ where: { id: contract.landlordId } }),
        this.prisma.user.findUniqueOrThrow({ where: { id: contract.tenantId } }),
      ]);

      contractText = await this.aiService.generateContract(
        this.buildAiInput({
          landlord,
          tenant,
          property: contract.property,
          canon: dto.canon ?? contract.canon,
          startDate: startDateIso,
          endDate: endDateIso,
          depositAmount: dto.depositAmount ?? contract.depositAmount,
          depositRequired: dto.depositRequired ?? contract.depositRequired,
          specialConditions: dto.specialConditions ?? contract.specialConditions ?? undefined,
        }),
      );
    }

    const updated = await this.prisma.contract.update({
      where: { id },
      data: {
        canon: dto.canon,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        depositAmount: dto.depositAmount,
        depositRequired: dto.depositRequired,
        specialConditions: dto.specialConditions,
        contractText,
      },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_UPDATED,
      title: 'Contrato actualizado',
      description: 'Se actualizaron los datos del contrato en borrador',
      metadata: { contractId: contract.id },
    });

    return updated;
  }

  /** POST /api/contracts/:id/send — DRAFT → SENT. Notifica al arrendatario por email. */
  async send(requester: AuthenticatedUser, id: string): Promise<Contract> {
    const contract = await this.findContractOrFail(id);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException('No tienes permiso para enviar este contrato');
    }

    if (contract.status !== ContractStatus.DRAFT) {
      throw new ConflictException('El contrato debe estar en borrador para poder enviarse a firma');
    }

    const updated = await this.prisma.contract.update({
      where: { id },
      data: { status: ContractStatus.SENT },
    });

    const { landlord, tenant } = await this.getParties(contract);
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const tenantContractUrl = `${frontendUrl}/tenant/contract`;

    const { subject, html } = contractSentTemplate({
      tenantName: tenant.name,
      landlordName: landlord.name,
      propertyName: contract.property.name,
      propertyAddress: contract.property.address,
      canon: contract.canon,
      contractUrl: tenantContractUrl,
    });
    const emailSent = await this.mailService.send({ to: tenant.email, subject, html });

    // Bloque 8: el email ya se envió arriba con su plantilla específica
    // (`contract-sent`) — se registra ese resultado en `Notification` y se
    // dispara solo el canal PUSH vía `notify()` (ver `NotificationsService`).
    const notificationParams = {
      type: NOTIFICATION_TYPES.CONTRACT_SENT,
      title: subject,
      body: `${landlord.name} te envió el contrato de arrendamiento de ${contract.property.name} para tu firma.`,
      relatedEntity: NOTIFICATION_RELATED_ENTITIES.CONTRACT,
      relatedId: contract.id,
    };
    await this.notificationsService.recordEmailResult(tenant.id, notificationParams, emailSent);
    await this.notificationsService.notify(
      tenant.id,
      { ...notificationParams, url: tenantContractUrl },
      [NotificationChannel.PUSH],
    );

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_SENT,
      title: 'Contrato enviado para firma',
      description: `Se envió el contrato a ${tenant.name} para su firma`,
      metadata: { contractId: contract.id },
    });

    return updated;
  }

  /**
   * POST /api/contracts/:id/sign — firma biométrica (sección 7, Bloque 5).
   * Reglas exactas:
   *  - El ARRENDATARIO solo puede firmar en SENT → pasa a SIGNED_BY_TENANT.
   *  - El ARRENDADOR (o staff de su agencia) puede firmar en DRAFT/SENT sin
   *    cambiar el estado (firma anticipada), o en SIGNED_BY_TENANT → pasa a
   *    ACTIVE y el inmueble pasa a RENTED.
   * Al activarse: calcula `documentHash`, genera el PDF, envía
   * `contract-signed` a ambas partes con el PDF adjunto, y expira el
   * contrato anterior si este contrato es una renovación (ver
   * `CONTRACT_TIMELINE_EVENT_TYPES`).
   */
  async sign(requester: AuthenticatedUser, id: string, dto: SignContractDto): Promise<Contract> {
    const contract = await this.findContractOrFail(id);
    const isTenant = requester.role === UserRole.TENANT && requester.id === contract.tenantId;
    const isLandlordSide = this.canManageProperty(requester, contract.property);

    if (!isTenant && !isLandlordSide) {
      throw new ForbiddenException('No tienes permiso para firmar este contrato');
    }

    const gps: Prisma.InputJsonValue = { lat: dto.gps.lat, lng: dto.gps.lng };

    if (isTenant) {
      return this.signAsTenant(contract, dto.signatureSvg, gps);
    }

    return this.signAsLandlord(contract, dto.signatureSvg, gps);
  }

  /**
   * POST /api/contracts/:id/generate-pdf — genera/regenera el PDF. Se
   * restringe al arrendador/staff (misma ownership que `update`): es una
   * acción de escritura sobre el documento, no una simple consulta.
   */
  async generatePdf(requester: AuthenticatedUser, id: string): Promise<Contract> {
    const contract = await this.findContractOrFail(id);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException('No tienes permiso para generar el PDF de este contrato');
    }

    return this.regeneratePdf(contract);
  }

  /**
   * GET /api/contracts/:id/pdf — sección 7. Se opta por devolver la URL
   * firmada en el body de la respuesta (formato estándar del API) en lugar
   * de un redirect, para que el frontend controle la descarga/apertura —
   * mismo patrón que las fotos de `Property` (URLs firmadas nunca directas,
   * regla absoluta #9).
   */
  async getPdfUrl(requester: AuthenticatedUser, id: string): Promise<{ url: string }> {
    const contract = await this.findContractOrFail(id);

    if (!this.canView(requester, contract)) {
      throw new ForbiddenException('No tienes permiso para descargar el PDF de este contrato');
    }

    if (!contract.pdfUrl) {
      throw new NotFoundException('El PDF del contrato aún no ha sido generado');
    }

    const url = await this.storageService.getSignedUrl(contract.pdfUrl);
    return { url };
  }

  /**
   * POST /api/contracts/:id/renew — crea un NUEVO contrato DRAFT copiando
   * los datos del actual: `startDate` = `endDate` del anterior, `endDate`
   * +1 año. El canon se resuelve con `resolveRenewalCanon` (Bloque 11):
   * por defecto se ajusta con el IPC vigente (`IpcService.getCurrentIpc`),
   * pero el body admite `{ canon?, applyIpc? }` para forzar un valor
   * explícito o desactivar el ajuste (ver `RenewContractDto`).
   *
   * El schema no tiene un campo de relación entre un contrato y su
   * renovación (regla absoluta #1 — no inventar campos), así que el enlace
   * se registra únicamente vía `TimelineEvent` (`CONTRACT_RENEWED`, con
   * `metadata: { previousContractId, newContractId }`). El contrato
   * anterior permanece ACTIVE hasta que la renovación se firma y activa
   * (`sign` → `expirePreviousContractIfRenewal`), momento en el que pasa a
   * EXPIRED — no antes, para no dejar el inmueble sin contrato vigente
   * mientras la renovación está en trámite.
   */
  async renew(
    requester: AuthenticatedUser,
    id: string,
    dto: RenewContractDto,
  ): Promise<RenewContractResult> {
    const contract = await this.findContractOrFail(id);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException('No tienes permiso para renovar este contrato');
    }

    if (
      contract.status !== ContractStatus.ACTIVE &&
      contract.status !== ContractStatus.EXPIRING_SOON
    ) {
      throw new ConflictException('Solo puedes renovar un contrato activo o próximo a vencer');
    }

    const existingRenewal = await this.findRenewalEvent(contract.propertyId, contract.id);
    if (existingRenewal) {
      throw new ConflictException('Este contrato ya tiene una renovación en trámite');
    }

    const newStartDate = contract.endDate;
    const newEndDate = new Date(newStartDate);
    newEndDate.setFullYear(newEndDate.getFullYear() + 1);

    const {
      canon: newCanon,
      ipcRecordInput,
      warning,
    } = await this.resolveRenewalCanon(contract, dto);

    const { landlord, tenant } = await this.getParties(contract);

    const contractText = await this.aiService.generateContract(
      this.buildAiInput({
        landlord,
        tenant,
        property: contract.property,
        canon: newCanon,
        startDate: newStartDate.toISOString(),
        endDate: newEndDate.toISOString(),
        depositAmount: contract.depositAmount,
        depositRequired: contract.depositRequired,
        specialConditions: contract.specialConditions ?? undefined,
        ipcAdjustment: ipcRecordInput,
      }),
    );

    const newContract = await this.prisma.contract.create({
      data: {
        propertyId: contract.propertyId,
        landlordId: contract.landlordId,
        tenantId: contract.tenantId,
        canon: newCanon,
        startDate: newStartDate,
        endDate: newEndDate,
        depositAmount: contract.depositAmount,
        depositRequired: contract.depositRequired,
        specialConditions: contract.specialConditions,
        contractText,
      },
    });

    if (ipcRecordInput) {
      await this.prisma.ipcRecord.create({
        data: {
          contractId: newContract.id,
          year: ipcRecordInput.year,
          percentage: ipcRecordInput.percentage,
          previousCanon: ipcRecordInput.previousCanon,
          newCanon: ipcRecordInput.newCanon,
          appliedAt: new Date(),
        },
      });
    }

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_RENEWED,
      title: 'Renovación de contrato iniciada',
      description: ipcRecordInput
        ? `Se creó un nuevo contrato en borrador con el canon ajustado por IPC (${ipcRecordInput.percentage.toFixed(2)}%)`
        : 'Se creó un nuevo contrato en borrador para renovar el arriendo',
      metadata: { previousContractId: contract.id, newContractId: newContract.id },
    });

    await this.notifyRenewalToTenant(newContract, contract.property, tenant, ipcRecordInput);

    return { contract: newContract, warning };
  }

  /**
   * Resuelve el canon del nuevo contrato de una renovación y, si aplica, los
   * datos para su `IpcRecord` — reglas exactas documentadas en
   * `RenewContractDto` (Bloque 11):
   *  1. `dto.canon` explícito: prioridad sobre `applyIpc`. Solo genera
   *     `IpcRecord` si difiere del canon actual, con el porcentaje derivado
   *     del propio valor (no del IPC configurado) — y advierte si ese
   *     porcentaje supera el IPC vigente (tope legal del 100%).
   *  2. `dto.applyIpc === false` (sin `canon`): mismo canon, sin `IpcRecord`.
   *  3. Por defecto: usa `IpcService.getCurrentIpc()`. Si no hay porcentaje
   *     disponible (`percentage: null`), no calcula nada — deja el mismo
   *     canon y advierte que se configure el IPC manualmente.
   */
  private async resolveRenewalCanon(
    contract: Contract,
    dto: RenewContractDto,
  ): Promise<{ canon: number; ipcRecordInput?: IpcRecordInput; warning?: string }> {
    const previousCanon = contract.canon;

    if (dto.canon !== undefined) {
      if (dto.canon === previousCanon) {
        return { canon: dto.canon };
      }

      const percentage = (dto.canon / previousCanon - 1) * 100;
      const currentIpc = await this.ipcService.getCurrentIpc();

      return {
        canon: dto.canon,
        ipcRecordInput: { year: currentIpc.year, percentage, previousCanon, newCanon: dto.canon },
        warning: this.buildIpcCapWarning(percentage, currentIpc.percentage),
      };
    }

    if (dto.applyIpc === false) {
      return { canon: previousCanon };
    }

    const currentIpc = await this.ipcService.getCurrentIpc();

    if (currentIpc.percentage === null) {
      return {
        canon: previousCanon,
        warning:
          'No hay un IPC configurado (ni el DANE respondió, ni IPC_RATE_PERCENT/IPC_YEAR están definidas). ' +
          'Se renovó con el mismo canon: configura el IPC manualmente o envía "canon" explícito en el body de la renovación.',
      };
    }

    const newCanon = Math.round(previousCanon * (1 + currentIpc.percentage / 100));

    return {
      canon: newCanon,
      ipcRecordInput: {
        year: currentIpc.year,
        percentage: currentIpc.percentage,
        previousCanon,
        newCanon,
      },
      warning: this.buildIpcCapWarning(currentIpc.percentage, currentIpc.percentage),
    };
  }

  /**
   * Advertencia si `appliedPercentage` supera `capPercentage` (Ley 820 de
   * 2003: tope del 100% del IPC del año calendario anterior). `capPercentage`
   * en `null` significa que no hay IPC de referencia contra el cual comparar
   * (ver `IpcService.getCurrentIpc`) — en ese caso no se puede advertir nada.
   */
  private buildIpcCapWarning(
    appliedPercentage: number,
    capPercentage: number | null,
  ): string | undefined {
    if (capPercentage === null || appliedPercentage <= capPercentage + 0.0001) {
      return undefined;
    }
    return (
      `El porcentaje aplicado (${appliedPercentage.toFixed(2)}%) supera el IPC configurado ` +
      `(${capPercentage.toFixed(2)}%). La Ley 820 de 2003 topa el reajuste anual al 100% del IPC del año calendario anterior.`
    );
  }

  /**
   * Notifica al arrendatario que se inició una renovación (push + email
   * genéricos vía `notify()`, sin plantilla específica — Bloque 11). Antes
   * de este bloque `renew()` no notificaba a nadie; se agrega aquí porque el
   * arrendatario necesita conocer el nuevo canon (con o sin ajuste de IPC)
   * antes de que el arrendador le envíe el contrato a firmar.
   */
  private async notifyRenewalToTenant(
    newContract: Contract,
    property: Property,
    tenant: User,
    ipcRecordInput?: IpcRecordInput,
  ): Promise<void> {
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const tenantContractUrl = `${frontendUrl}/tenant/contract`;

    const body = ipcRecordInput
      ? `Se inició la renovación de tu contrato de ${property.name}: el nuevo canon será ${formatCurrency(newContract.canon)} (ajuste del ${ipcRecordInput.percentage.toFixed(2)}% por IPC ${ipcRecordInput.year}). Firma cuando tu arrendador te lo envíe.`
      : `Se inició la renovación de tu contrato de ${property.name} con el mismo canon de ${formatCurrency(newContract.canon)}. Firma cuando tu arrendador te lo envíe.`;

    await this.notificationsService.notify(tenant.id, {
      type: NOTIFICATION_TYPES.CONTRACT_RENEWED,
      title: `Renovación de contrato iniciada: ${property.name}`,
      body,
      relatedEntity: NOTIFICATION_RELATED_ENTITIES.CONTRACT,
      relatedId: newContract.id,
      url: tenantContractUrl,
    });
  }

  /**
   * GET /api/contracts/:id/ipc-history — historial de ajustes de IPC del
   * contrato (Bloque 11). Ownership igual que `findOne`. Alcance: solo los
   * `IpcRecord` de ESTE contrato. Rastrear la cadena completa de
   * renovaciones (contrato original → renovación → su propia renovación...)
   * implicaría seguir recursivamente `TimelineEvent.metadata.previousContractId`
   * sin un límite claro de profundidad y sin un campo de enlace dedicado en
   * el schema (regla absoluta #1) — se documenta como decisión de alcance:
   * el frontend puede navegar al contrato anterior con el mismo mecanismo
   * que usa `expirePreviousContractIfRenewal` si necesita el historial
   * completo de la cadena.
   */
  async getIpcHistory(requester: AuthenticatedUser, id: string): Promise<IpcRecord[]> {
    const contract = await this.findContractOrFail(id);

    if (!this.canView(requester, contract)) {
      throw new ForbiddenException(
        'No tienes permiso para ver el historial de IPC de este contrato',
      );
    }

    return this.prisma.ipcRecord.findMany({
      where: { contractId: contract.id },
      orderBy: { year: 'desc' },
    });
  }

  /**
   * POST /api/contracts/:id/terminate — [landlord/staff] ACTIVE →
   * TERMINATED. El inmueble vuelve a AVAILABLE y se notifica a ambas
   * partes.
   */
  async terminate(requester: AuthenticatedUser, id: string): Promise<Contract> {
    const contract = await this.findContractOrFail(id);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException(
        'Solo el arrendador o el personal de la agencia pueden terminar el contrato',
      );
    }

    if (contract.status !== ContractStatus.ACTIVE) {
      throw new ConflictException('Solo puedes terminar un contrato que esté activo');
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.contract.update({ where: { id }, data: { status: ContractStatus.TERMINATED } }),
      this.prisma.property.update({
        where: { id: contract.propertyId },
        data: { status: PropertyStatus.AVAILABLE },
      }),
    ]);

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_TERMINATED,
      title: 'Contrato terminado',
      description: `${requester.name} terminó el contrato anticipadamente`,
      metadata: { contractId: contract.id, terminatedBy: requester.id },
    });

    const { landlord, tenant } = await this.getParties(contract);
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });

    for (const [recipient, contractUrl] of [
      [tenant, `${frontendUrl}/tenant/contract`],
      [landlord, `${frontendUrl}/landlord/contracts/${contract.id}`],
    ] as const) {
      const { subject, html } = contractTerminatedTemplate({
        recipientName: recipient.name,
        propertyName: contract.property.name,
        propertyAddress: contract.property.address,
        terminatedByName: requester.name,
      });
      const emailSent = await this.mailService.send({ to: recipient.email, subject, html });

      const notificationParams = {
        type: NOTIFICATION_TYPES.CONTRACT_TERMINATED,
        title: subject,
        body: `${requester.name} terminó anticipadamente el contrato de ${contract.property.name}.`,
        relatedEntity: NOTIFICATION_RELATED_ENTITIES.CONTRACT,
        relatedId: contract.id,
      };
      await this.notificationsService.recordEmailResult(
        recipient.id,
        notificationParams,
        emailSent,
      );
      await this.notificationsService.notify(
        recipient.id,
        { ...notificationParams, url: contractUrl },
        [NotificationChannel.PUSH],
      );
    }

    return updated;
  }

  /**
   * POST /api/contracts/:id/service-units — [landlord/staff], contrato
   * ACTIVE. `ServiceUnit` (sección 5) es lo que hace usable el modo
   * `Property.serviceMode = SHARED_PERSONS` en `ServiceBillsService.split`
   * (Bloque 9): sin al menos una unidad configurada por contrato activo del
   * inmueble, un recibo no se puede repartir por número de personas. No
   * existe un flujo de UI dedicado todavía (sección 8 no define una
   * pantalla para esto) — se expone como un endpoint mínimo para que el
   * arrendador/staff pueda configurarlas manualmente antes de dividir un
   * recibo.
   */
  async addServiceUnit(
    requester: AuthenticatedUser,
    contractId: string,
    dto: CreateServiceUnitDto,
  ): Promise<ServiceUnit> {
    const contract = await this.findContractOrFail(contractId);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException(
        'No tienes permiso para configurar las unidades de servicio de este contrato',
      );
    }

    if (contract.status !== ContractStatus.ACTIVE) {
      throw new ConflictException(
        'El contrato debe estar activo para configurar sus unidades de servicio',
      );
    }

    const unit = await this.prisma.serviceUnit.create({
      data: { contractId: contract.id, unitName: dto.unitName, persons: dto.persons },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.SERVICE_UNIT_ADDED,
      title: 'Unidad de servicio agregada',
      description: `Se agregó la unidad "${unit.unitName}" (${unit.persons} persona(s)) al contrato`,
      metadata: { contractId: contract.id, serviceUnitId: unit.id },
    });

    return unit;
  }

  /** GET /api/contracts/:id/service-units — mismo criterio de visibilidad que `findOne`. */
  async listServiceUnits(requester: AuthenticatedUser, contractId: string): Promise<ServiceUnit[]> {
    const contract = await this.findContractOrFail(contractId);

    if (!this.canView(requester, contract)) {
      throw new ForbiddenException(
        'No tienes permiso para ver las unidades de servicio de este contrato',
      );
    }

    return this.prisma.serviceUnit.findMany({
      where: { contractId: contract.id },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** DELETE /api/contracts/:id/service-units/:unitId — [landlord/staff], contrato ACTIVE. */
  async removeServiceUnit(
    requester: AuthenticatedUser,
    contractId: string,
    unitId: string,
  ): Promise<{ deleted: true }> {
    const contract = await this.findContractOrFail(contractId);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException(
        'No tienes permiso para configurar las unidades de servicio de este contrato',
      );
    }

    if (contract.status !== ContractStatus.ACTIVE) {
      throw new ConflictException(
        'El contrato debe estar activo para configurar sus unidades de servicio',
      );
    }

    const unit = await this.prisma.serviceUnit.findUnique({ where: { id: unitId } });
    if (!unit || unit.contractId !== contract.id) {
      throw new NotFoundException('La unidad de servicio no existe en este contrato');
    }

    await this.prisma.serviceUnit.delete({ where: { id: unitId } });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.SERVICE_UNIT_REMOVED,
      title: 'Unidad de servicio eliminada',
      description: `Se eliminó la unidad "${unit.unitName}" del contrato`,
      metadata: { contractId: contract.id, serviceUnitId: unit.id },
    });

    return { deleted: true };
  }

  // ─── Firma (privado) ────────────────────────────────────────────────

  private async signAsTenant(
    contract: ContractWithProperty,
    signatureSvg: string,
    gps: Prisma.InputJsonValue,
  ): Promise<Contract> {
    if (contract.status !== ContractStatus.SENT) {
      throw new ConflictException(
        'El contrato aún no está disponible para tu firma. Debe estar en estado "enviado"',
      );
    }

    const updated = await this.prisma.contract.update({
      where: { id: contract.id },
      data: {
        tenantSignatureSvg: signatureSvg,
        tenantSignatureGps: gps,
        tenantSignedAt: new Date(),
        status: ContractStatus.SIGNED_BY_TENANT,
      },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_SIGNED_BY_TENANT,
      title: 'El arrendatario firmó el contrato',
      description: 'El arrendatario registró su firma biométrica',
      metadata: { contractId: contract.id },
    });

    return updated;
  }

  private async signAsLandlord(
    contract: ContractWithProperty,
    signatureSvg: string,
    gps: Prisma.InputJsonValue,
  ): Promise<Contract> {
    const isPreSign = LANDLORD_PRE_SIGN_STATUSES.includes(contract.status);
    const isActivating = contract.status === ContractStatus.SIGNED_BY_TENANT;

    if (!isPreSign && !isActivating) {
      throw new ConflictException(
        'El contrato ya fue firmado por el arrendador o no admite firmas en su estado actual',
      );
    }

    const now = new Date();

    if (isPreSign) {
      // Firma anticipada (antes de enviar o mientras está enviado): se
      // guarda la firma sin cambiar el estado del contrato.
      return this.prisma.contract.update({
        where: { id: contract.id },
        data: {
          landlordSignatureSvg: signatureSvg,
          landlordSignatureGps: gps,
          landlordSignedAt: now,
        },
      });
    }

    const documentHash = this.computeDocumentHash(
      contract.contractText ?? '',
      signatureSvg,
      contract.tenantSignatureSvg ?? '',
    );

    const [activated] = await this.prisma.$transaction([
      this.prisma.contract.update({
        where: { id: contract.id },
        data: {
          landlordSignatureSvg: signatureSvg,
          landlordSignatureGps: gps,
          landlordSignedAt: now,
          status: ContractStatus.ACTIVE,
          documentHash,
        },
      }),
      this.prisma.property.update({
        where: { id: contract.propertyId },
        data: { status: PropertyStatus.RENTED },
      }),
    ]);

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_SIGNED_BY_LANDLORD,
      title: 'El arrendador firmó el contrato',
      description: 'El arrendador registró su firma biométrica',
      metadata: { contractId: contract.id },
    });
    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_ACTIVATED,
      title: 'Contrato activo',
      description: 'Ambas partes firmaron el contrato; el inmueble pasó a arrendado',
      metadata: { contractId: contract.id },
    });

    await this.expirePreviousContractIfRenewal({ ...contract, ...activated });

    const withProperty: ContractWithProperty = { ...activated, property: contract.property };
    const withPdf = await this.regeneratePdf(withProperty);

    await this.sendContractSignedEmails({ ...withProperty, ...withPdf });

    return withPdf;
  }

  /**
   * Si este contrato es la renovación de otro (enlazado vía
   * `CONTRACT_RENEWED` en el timeline, ver `renew()`), expira el contrato
   * anterior al activarse este. No se hace dentro de la misma transacción
   * de activación porque `TimelineService` siempre opera contra
   * `PrismaService` directamente (mismo patrón que el resto del módulo).
   */
  private async expirePreviousContractIfRenewal(contract: Contract): Promise<void> {
    const renewalEvent = await this.findRenewalEventByNewContract(contract.propertyId, contract.id);
    if (!renewalEvent) {
      return;
    }

    const metadata = renewalEvent.metadata as { previousContractId?: string } | null;
    const previousContractId = metadata?.previousContractId;
    if (!previousContractId) {
      return;
    }

    const previousContract = await this.prisma.contract.findUnique({
      where: { id: previousContractId },
    });
    if (!previousContract || previousContract.status !== ContractStatus.ACTIVE) {
      return;
    }

    await this.prisma.contract.update({
      where: { id: previousContract.id },
      data: { status: ContractStatus.EXPIRED },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_EXPIRED,
      title: 'Contrato anterior expirado',
      description: 'El contrato anterior expiró automáticamente al activarse su renovación',
      metadata: { contractId: previousContract.id, renewedByContractId: contract.id },
    });
  }

  private async regeneratePdf(contract: ContractWithProperty): Promise<Contract> {
    const { landlord, tenant } = await this.getParties(contract);
    const pdfBuffer = await this.pdfService.generate({
      contract,
      property: contract.property,
      landlord,
      tenant,
    });

    const storagePath = `contracts/${contract.id}/${randomUUID()}.pdf`;
    await this.storageService.upload(storagePath, pdfBuffer, 'application/pdf');

    const updated = await this.prisma.contract.update({
      where: { id: contract.id },
      data: { pdfUrl: storagePath },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_PDF_GENERATED,
      title: 'PDF del contrato generado',
      description: 'Se generó o actualizó el PDF del contrato',
      metadata: { contractId: contract.id },
    });

    return updated;
  }

  private async sendContractSignedEmails(contract: ContractWithProperty): Promise<void> {
    const { landlord, tenant } = await this.getParties(contract);
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });

    if (!contract.pdfUrl) {
      return;
    }

    const pdfBuffer = await this.readPdfForAttachment(contract);

    for (const [recipient, contractUrl] of [
      [landlord, `${frontendUrl}/landlord/contracts/${contract.id}`],
      [tenant, `${frontendUrl}/tenant/contract`],
    ] as const) {
      const { subject, html } = contractSignedTemplate({
        recipientName: recipient.name,
        propertyName: contract.property.name,
        propertyAddress: contract.property.address,
        canon: contract.canon,
        contractUrl,
      });

      const emailSent = await this.mailService.send({
        to: recipient.email,
        subject,
        html,
        attachments: pdfBuffer
          ? [{ filename: `contrato-${contract.id}.pdf`, content: pdfBuffer }]
          : undefined,
      });

      const notificationParams = {
        type: NOTIFICATION_TYPES.CONTRACT_SIGNED,
        title: subject,
        body: `El contrato de arrendamiento de ${contract.property.name} quedó activo: ambas partes lo firmaron.`,
        relatedEntity: NOTIFICATION_RELATED_ENTITIES.CONTRACT,
        relatedId: contract.id,
      };
      await this.notificationsService.recordEmailResult(
        recipient.id,
        notificationParams,
        emailSent,
      );
      await this.notificationsService.notify(
        recipient.id,
        { ...notificationParams, url: contractUrl },
        [NotificationChannel.PUSH],
      );
    }
  }

  /**
   * Descarga el PDF ya subido al storage para adjuntarlo al email. Se lee
   * de vuelta (en lugar de reutilizar el buffer recién generado) para que
   * el adjunto sea exactamente el mismo archivo que queda disponible en
   * `GET /:id/pdf`, sin importar el modo de storage (Supabase o local).
   */
  private async readPdfForAttachment(contract: Contract): Promise<Buffer | null> {
    if (!contract.pdfUrl) {
      return null;
    }
    try {
      const signedUrl = await this.storageService.getSignedUrl(contract.pdfUrl);
      const response = await fetch(signedUrl);
      if (!response.ok) {
        return null;
      }
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch {
      return null;
    }
  }

  // ─── Ownership (sección 6, mismo criterio que PropertiesService) ─────

  private canManageProperty(requester: AuthenticatedUser, property: Property): boolean {
    if (property.landlordId === requester.id) {
      return true;
    }

    return (
      requester.role === UserRole.AGENCY_ADMIN &&
      requester.agencyId !== null &&
      requester.agencyId === property.agencyId
    );
  }

  private canView(requester: AuthenticatedUser, contract: ContractWithProperty): boolean {
    if (requester.id === contract.landlordId || requester.id === contract.tenantId) {
      return true;
    }

    if (requester.role === UserRole.AGENCY_ADMIN) {
      return requester.agencyId !== null && requester.agencyId === contract.property.agencyId;
    }

    if (requester.role === UserRole.AGENT) {
      return (
        requester.agencyId !== null &&
        requester.agencyId === contract.property.agencyId &&
        contract.landlordId === requester.id
      );
    }

    return false;
  }

  private buildRoleWhere(requester: AuthenticatedUser): Prisma.ContractWhereInput {
    switch (requester.role) {
      case UserRole.LANDLORD:
        return { landlordId: requester.id };

      case UserRole.TENANT:
        return { tenantId: requester.id };

      case UserRole.AGENCY_ADMIN:
        if (!requester.agencyId) {
          throw new ForbiddenException('No perteneces a ninguna agencia');
        }
        return { property: { agencyId: requester.agencyId } };

      case UserRole.AGENT:
        if (!requester.agencyId) {
          throw new ForbiddenException('No perteneces a ninguna agencia');
        }
        return { landlordId: requester.id, property: { agencyId: requester.agencyId } };

      default:
        return { id: '__unreachable__' };
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────

  private async findPropertyOrFail(id: string): Promise<Property> {
    const property = await this.prisma.property.findUnique({ where: { id } });
    if (!property) {
      throw new NotFoundException('El inmueble no existe');
    }
    return property;
  }

  private async findTenantOrFail(tenantId: string): Promise<User> {
    const tenant = await this.prisma.user.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException('El arrendatario no existe');
    }
    if (tenant.role !== UserRole.TENANT) {
      throw new BadRequestException('El usuario indicado no tiene rol de arrendatario');
    }
    return tenant;
  }

  private async findContractOrFail(id: string): Promise<ContractWithProperty> {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: { property: true },
    });
    if (!contract) {
      throw new NotFoundException('El contrato no existe');
    }
    return contract;
  }

  private async getParties(contract: {
    tenantId: string;
    landlordId: string;
  }): Promise<{ landlord: User; tenant: User }> {
    const [landlord, tenant] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: contract.landlordId } }),
      this.prisma.user.findUniqueOrThrow({ where: { id: contract.tenantId } }),
    ]);
    return { landlord, tenant };
  }

  private async findRenewalEvent(propertyId: string, previousContractId: string) {
    return this.prisma.timelineEvent.findFirst({
      where: {
        propertyId,
        type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_RENEWED,
        metadata: { path: ['previousContractId'], equals: previousContractId },
      },
    });
  }

  private async findRenewalEventByNewContract(propertyId: string, newContractId: string) {
    return this.prisma.timelineEvent.findFirst({
      where: {
        propertyId,
        type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_RENEWED,
        metadata: { path: ['newContractId'], equals: newContractId },
      },
    });
  }

  private assertValidDateRange(startDateIso: string, endDateIso: string): void {
    if (new Date(startDateIso).getTime() >= new Date(endDateIso).getTime()) {
      throw new BadRequestException(
        'La fecha de finalización debe ser posterior a la fecha de inicio',
      );
    }
  }

  /** SHA-256 del texto del contrato concatenado con ambas firmas (sección 7, Bloque 5). */
  private computeDocumentHash(
    contractText: string,
    landlordSvg: string,
    tenantSvg: string,
  ): string {
    return createHash('sha256').update(`${contractText}|${landlordSvg}|${tenantSvg}`).digest('hex');
  }

  private buildAiInput(params: {
    landlord: User;
    tenant: User;
    property: Property;
    canon: number;
    startDate: string;
    endDate: string;
    depositAmount: number;
    depositRequired: boolean;
    specialConditions?: string;
    /** Bloque 11: presente solo cuando `renew()` aplicó un reajuste de IPC, ver `GenerateContractInput`. */
    ipcAdjustment?: IpcRecordInput;
  }): GenerateContractInput {
    return {
      landlordName: params.landlord.name,
      landlordEmail: params.landlord.email,
      tenantName: params.tenant.name,
      tenantEmail: params.tenant.email,
      propertyName: params.property.name,
      propertyAddress: params.property.address,
      propertyCity: params.property.city,
      propertyType: params.property.type,
      canon: params.canon,
      startDate: params.startDate,
      endDate: params.endDate,
      depositAmount: params.depositAmount,
      depositRequired: params.depositRequired,
      specialConditions: params.specialConditions,
      ipcAdjustment: params.ipcAdjustment,
    };
  }
}
