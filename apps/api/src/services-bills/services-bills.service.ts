import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Contract,
  ContractStatus,
  Property,
  ServiceBill,
  ServiceBillSplit,
  ServiceMode,
  ServiceUnit,
  UserRole,
} from '@prisma/client';
import { formatCurrency, formatDateLong } from '@llave/shared';
import { randomUUID } from 'crypto';
import { AiService } from '../ai/ai.service';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { ACTIVE_CONTRACT_STATUSES } from '../common/constants/contract.constants';
import {
  NOTIFICATION_RELATED_ENTITIES,
  NOTIFICATION_TYPES,
} from '../common/constants/notification.constants';
import {
  SERVICE_BILL_STATUSES,
  SERVICE_BILL_TIMELINE_EVENT_TYPES,
  SERVICE_TYPE_LABELS,
} from '../common/constants/service-bill.constants';
import { AppConfig } from '../config/configuration';
import { NotificationsService } from '../notifications/notifications.service';
import { PERIOD_REGEX } from '../payments/dto/period.constants';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { TimelineService } from '../timeline/timeline.service';
import { CreateServiceBillDto } from './dto/create-service-bill.dto';
import { ListServiceBillsQueryDto } from './dto/list-service-bills-query.dto';
import { UpdateServiceBillDto } from './dto/update-service-bill.dto';

export type ServiceBillWithSplits = ServiceBill & { splits: ServiceBillSplit[] };
type ServiceBillWithRelations = ServiceBillWithSplits & { property: Property };
type ServiceUnitWithContract = ServiceUnit & { contract: Contract };
type ComputedSplit = { tenantId: string; unitName: string; persons: number; amount: number };

export interface PaginatedServiceBills {
  items: ServiceBill[];
  total: number;
  page: number;
  limit: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

/**
 * Marcador de "subida en curso" para los campos requeridos por el schema
 * (`photoUrl`, sección 5) mientras se resuelve el huevo-gallina de
 * `create()` (ver el comentario de ese método). Nunca queda expuesto al
 * cliente: se sobrescribe antes de que la respuesta salga del método.
 */
const UPLOADING_PLACEHOLDER_PHOTO_PATH = '__uploading__';

/** Unidad usada en el split de `Property.serviceMode = SINGLE` (sección 7). */
const SINGLE_SPLIT_UNIT_NAME = 'Inmueble completo';

const EXTENSION_BY_MIMETYPE: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

/**
 * Estados de `Contract` sobre los que tiene sentido dividir un recibo de
 * servicio (mismo criterio que `BILLABLE_CONTRACT_STATUSES`, privado, de
 * `PaymentsService` — duplicado aquí a propósito, mismo patrón de
 * duplicación deliberada que `canManageProperty`/`canView` entre módulos):
 * un contrato SENT/SIGNED_BY_TENANT todavía no representa una ocupación
 * real del inmueble que deba pagar servicios.
 */
const BILLABLE_CONTRACT_STATUSES: readonly ContractStatus[] = [
  ContractStatus.ACTIVE,
  ContractStatus.EXPIRING_SOON,
];

/**
 * Validación defensiva de la extracción de la IA (sección 9.3) antes de
 * copiarla a los campos oficiales del recibo (`totalAmount`, `dueDate`,
 * `billingPeriod`). `AiService.analyzeServiceBill` ya valida la forma exacta
 * de la respuesta de Claude contra el prompt (JSON válido, tipos correctos),
 * pero eso no garantiza que los *valores* tengan sentido de negocio (un
 * `dueDate` técnicamente parseable pero absurdo, un `period` con formato
 * libre, un `amount` con decimales o desproporcionado) — de ahí esta segunda
 * capa de validación, específica de este flujo, justo antes de persistir.
 *
 * Criterio si un campo no pasa: no se copia al campo oficial (Prisma
 * `undefined` dentro de un `update` dilo deja intacto, mismo patrón que
 * `update()` más abajo con los campos opcionales del DTO) — el recibo queda
 * con el placeholder puesto en la creación (sección 9.2) y el usuario lo
 * corrige a mano vía `PATCH`. El valor `ai*` crudo sí se guarda siempre que
 * sea *representable* en el tipo de su columna (`aiAmount`/`aiPeriod` son
 * siempre representables porque `AiService` ya garantiza sus tipos base;
 * `aiDueDate` es la única excepción real: si el string no parsea a una fecha
 * válida, se guarda `null` en vez de un `Invalid Date`).
 */
const AI_DUE_DATE_RANGE_YEARS = 1;

/** `ServiceBill.totalAmount` es `Int` (COP): entero, positivo, por debajo de este techo (sección 7). */
const MAX_TOTAL_AMOUNT = 100_000_000;

/**
 * `/api/service-bills` — recibos de servicios públicos con OCR por IA
 * (sección 7, Bloque 9). Mismo patrón de ownership/visibilidad que
 * `PropertiesService`/`InventoryService`, aplicado sobre
 * `ServiceBill -> Property` en lugar de `Contract -> Property`.
 */
@Injectable()
export class ServiceBillsService {
  private readonly logger = new Logger(ServiceBillsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly timelineService: TimelineService,
    private readonly aiService: AiService,
    private readonly notificationsService: NotificationsService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  /**
   * POST /api/service-bills — [landlord dueño, staff de agencia, o tenant
   * con contrato activo sobre el inmueble] sube la foto de un recibo a
   * `service-bills/[billId]/` (sección 9.2) y dispara el análisis de IA
   * (sección 9.3).
   *
   * Huevo-gallina (documentado): `ServiceBill.photoUrl`, `totalAmount`,
   * `dueDate` y `billingPeriod` son campos requeridos en el schema (sección
   * 5), pero el path de storage necesita el `id` del recibo (que solo existe
   * tras crearlo) y los valores reales de monto/fecha/período dependen del
   * análisis de IA (que necesita la foto ya subida). Se resuelve creando el
   * registro con placeholders, subiendo la foto con ese `id` ya conocido, y
   * actualizando ambos en los pasos siguientes.
   *
   * Si el análisis de IA falla (red, respuesta inválida, etc.) no se pierde
   * la subida: el recibo queda creado con la foto y `status: "pending"` sin
   * `ai*`, listo para que el usuario corrija los datos a mano vía `update`.
   */
  async create(
    requester: AuthenticatedUser,
    dto: CreateServiceBillDto,
    file: Express.Multer.File,
  ): Promise<ServiceBillWithSplits> {
    const property = await this.findPropertyOrFail(dto.propertyId);

    if (!(await this.canView(requester, property))) {
      throw new ForbiddenException(
        'No tienes permiso para subir recibos de servicios de este inmueble',
      );
    }

    const now = new Date();

    const bill = await this.prisma.serviceBill.create({
      data: {
        propertyId: property.id,
        serviceType: dto.serviceType,
        photoUrl: UPLOADING_PLACEHOLDER_PHOTO_PATH,
        totalAmount: 0,
        dueDate: now,
        billingPeriod: this.currentPeriod(now),
      },
    });

    const photoUrl = await this.uploadPhoto(bill.id, file);
    let updated = await this.prisma.serviceBill.update({
      where: { id: bill.id },
      data: { photoUrl },
    });

    try {
      const analysis = await this.aiService.analyzeServiceBill(
        file.buffer.toString('base64'),
        file.mimetype,
      );
      const { aiDueDate, dueDate } = this.resolveAiDueDate(analysis.dueDate);
      const { aiAmount, totalAmount } = this.resolveAiAmount(analysis.amount);

      updated = await this.prisma.serviceBill.update({
        where: { id: bill.id },
        data: {
          aiCompany: analysis.company,
          aiAmount,
          aiDueDate,
          aiPeriod: analysis.period,
          aiConfidence: analysis.confidence,
          // Sugerencia inicial editable (sección 7): se copian a los campos
          // oficiales solo si pasan la validación de negocio (ver constantes
          // arriba); si no, quedan intactos con el placeholder de la
          // creación, que el usuario corrige después vía `update`.
          totalAmount,
          dueDate,
          billingPeriod: this.resolveBillingPeriod(analysis.period),
        },
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo analizar el recibo ${bill.id} con IA; queda "pending" para corrección manual: ` +
          (error instanceof Error ? error.message : String(error)),
      );
    }

    await this.timelineService.record({
      propertyId: property.id,
      type: SERVICE_BILL_TIMELINE_EVENT_TYPES.SERVICE_BILL_UPLOADED,
      title: 'Recibo de servicio subido',
      description: `Se subió un recibo de ${SERVICE_TYPE_LABELS[dto.serviceType]}`,
      metadata: { serviceBillId: bill.id },
    });

    return this.withSignedPhoto({ ...updated, splits: [] });
  }

  /** GET /api/service-bills/property/:propertyId — filtros por tipo de servicio y estado, paginado. */
  async findByProperty(
    requester: AuthenticatedUser,
    propertyId: string,
    query: ListServiceBillsQueryDto,
  ): Promise<PaginatedServiceBills> {
    const property = await this.findPropertyOrFail(propertyId);

    if (!(await this.canView(requester, property))) {
      throw new ForbiddenException(
        'No tienes permiso para ver los recibos de servicios de este inmueble',
      );
    }

    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const where = {
      propertyId: property.id,
      ...(query.serviceType ? { serviceType: query.serviceType } : {}),
      ...(query.status ? { status: query.status } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.serviceBill.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.serviceBill.count({ where }),
    ]);

    return {
      items: await Promise.all(items.map((bill) => this.withSignedPhoto(bill))),
      total,
      page,
      limit,
    };
  }

  /** GET /api/service-bills/:id — detalle con splits y análisis de IA, foto con URL firmada al vuelo. */
  async findOne(requester: AuthenticatedUser, id: string): Promise<ServiceBillWithSplits> {
    const bill = await this.findServiceBillOrFail(id);

    if (!(await this.canView(requester, bill.property))) {
      throw new ForbiddenException('No tienes permiso para ver este recibo de servicio');
    }

    return this.withSignedPhoto(bill);
  }

  /**
   * PATCH /api/service-bills/:id — corrige los datos extraídos por la IA
   * (sección 7). Nota sobre permisos (regla absoluta #1 — no inventar
   * campos): el schema no registra quién subió el recibo (no existe
   * `uploadedById` en `ServiceBill`), así que "el tenant que lo subió" se
   * interpreta como cualquier tenant con contrato activo sobre el inmueble
   * — el mismo criterio de acceso que la subida (`canView`). Decisión
   * documentada explícitamente aquí por la ambigüedad del schema.
   *
   * Si ya se notificó la división a los arrendatarios, 409 (no se puede
   * corregir un recibo cuyas cifras ya se comunicaron). Si hay splits sin
   * notificar y el `totalAmount` cambia, se eliminan esos splits (quedan
   * por recalcular con `POST /:id/split`) y el recibo vuelve a `"pending"`.
   */
  async update(
    requester: AuthenticatedUser,
    id: string,
    dto: UpdateServiceBillDto,
  ): Promise<ServiceBillWithSplits> {
    const bill = await this.findServiceBillOrFail(id);

    if (!(await this.canView(requester, bill.property))) {
      throw new ForbiddenException('No tienes permiso para corregir este recibo de servicio');
    }

    if (bill.splits.some((split) => split.notifiedAt !== null)) {
      throw new ConflictException(
        'Ya se notificó la división de este recibo a los arrendatarios; no puedes corregir sus datos',
      );
    }

    const changesTotalAmount =
      dto.totalAmount !== undefined && dto.totalAmount !== bill.totalAmount;
    const shouldClearSplits = changesTotalAmount && bill.splits.length > 0;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (shouldClearSplits) {
        await tx.serviceBillSplit.deleteMany({ where: { serviceBillId: bill.id } });
      }

      return tx.serviceBill.update({
        where: { id: bill.id },
        data: {
          totalAmount: dto.totalAmount,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
          billingPeriod: dto.billingPeriod,
          serviceType: dto.serviceType,
          status: shouldClearSplits ? SERVICE_BILL_STATUSES.PENDING : undefined,
        },
        include: { splits: true },
      });
    });

    await this.timelineService.record({
      propertyId: bill.propertyId,
      type: SERVICE_BILL_TIMELINE_EVENT_TYPES.SERVICE_BILL_UPDATED,
      title: 'Recibo de servicio corregido',
      description: shouldClearSplits
        ? 'Se corrigieron los datos del recibo; el monto cambió y se eliminó la división anterior (sin notificar) para recalcularla'
        : 'Se corrigieron los datos del recibo',
      metadata: { serviceBillId: bill.id },
    });

    return this.withSignedPhoto(updated);
  }

  /**
   * POST /api/service-bills/:id/split — [landlord/staff]. Reemplaza
   * cualquier split previo sin notificar; 409 si ya se notificó. La
   * estrategia depende de `Property.serviceMode` (sección 5/7):
   *
   *  - `SINGLE`: un único split al tenant del contrato activo del inmueble
   *    por el 100% (`unitName: "Inmueble completo"`).
   *  - `SHARED_PERSONS`: toma los `ServiceUnit` de todos los contratos
   *    activos del inmueble y divide proporcional a `persons`
   *    (`persons` de la unidad / suma de `persons`), redondeado hacia abajo
   *    a entero, con el residuo asignado íntegro a la unidad con más
   *    personas (así la suma de los splits es siempre exactamente
   *    `totalAmount`). 409 si no hay `ServiceUnit` configuradas.
   *  - `INDEPENDENT`: cada unidad debería tener su propio recibo (un
   *    `ServiceBill` no tiene un `unitId` en el schema, así que un mismo
   *    recibo no puede repartirse de forma inequívoca entre varias unidades
   *    independientes). Si el inmueble no tiene `ServiceUnit` configuradas,
   *    se trata igual que `SINGLE` (no hay noción de unidades). Si tiene
   *    exactamente una unidad activa, se identifica sin ambigüedad y se le
   *    asigna el 100%. Si tiene más de una, 409 con el mensaje de la
   *    sección 7 ("cada unidad tiene su propio recibo").
   */
  async split(requester: AuthenticatedUser, id: string): Promise<ServiceBillWithSplits> {
    const bill = await this.findServiceBillOrFail(id);

    if (!this.canManageProperty(requester, bill.property)) {
      throw new ForbiddenException('No tienes permiso para dividir este recibo de servicio');
    }

    if (bill.splits.some((split) => split.notifiedAt !== null)) {
      throw new ConflictException('Ya se notificó este recibo; no puedes volver a dividirlo');
    }

    const splitsToCreate = await this.computeSplits(bill.property, bill.totalAmount);

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.serviceBillSplit.deleteMany({ where: { serviceBillId: bill.id } });
      await tx.serviceBillSplit.createMany({
        data: splitsToCreate.map((split) => ({ serviceBillId: bill.id, ...split })),
      });

      return tx.serviceBill.update({
        where: { id: bill.id },
        data: { status: SERVICE_BILL_STATUSES.SPLIT },
        include: { splits: true },
      });
    });

    await this.timelineService.record({
      propertyId: bill.propertyId,
      type: SERVICE_BILL_TIMELINE_EVENT_TYPES.SERVICE_BILL_SPLIT,
      title: 'Recibo de servicio dividido',
      description: `Se dividió el recibo de ${SERVICE_TYPE_LABELS[bill.serviceType]} entre ${splitsToCreate.length} unidad(es)`,
      metadata: { serviceBillId: bill.id, splitsCount: splitsToCreate.length },
    });

    return this.withSignedPhoto(updated);
  }

  /**
   * POST /api/service-bills/:id/notify — [landlord/staff] notifica a cada
   * tenant de los splits su parte (push + email vía
   * `NotificationsService.notify()`, sin plantilla de email específica en
   * la sección 9.4 — usa la plantilla genérica con ambos canales, mismo
   * criterio que `PaymentsService.notifyPaymentGenerated`). Idempotente por
   * split: solo notifica los que no tengan `notifiedAt` todavía.
   */
  async notify(requester: AuthenticatedUser, id: string): Promise<ServiceBillWithSplits> {
    const bill = await this.findServiceBillOrFail(id);

    if (!this.canManageProperty(requester, bill.property)) {
      throw new ForbiddenException('No tienes permiso para notificar este recibo de servicio');
    }

    if (bill.splits.length === 0) {
      throw new ConflictException(
        'Primero debes dividir el recibo antes de notificar a los arrendatarios',
      );
    }

    const pendingSplits = bill.splits.filter((split) => !split.notifiedAt);
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const label = SERVICE_TYPE_LABELS[bill.serviceType];
    const now = new Date();

    for (const split of pendingSplits) {
      await this.notificationsService.notify(split.tenantId, {
        type: NOTIFICATION_TYPES.SERVICE_BILL_SPLIT_NOTIFIED,
        title: `Tu parte del servicio de ${label}: ${formatCurrency(split.amount)}`,
        body:
          `Te corresponden ${formatCurrency(split.amount)} del recibo de ${label} ` +
          `(${split.unitName}, ${split.persons} persona(s)) del período ${bill.billingPeriod}. ` +
          `Vence el ${formatDateLong(bill.dueDate)}.`,
        relatedEntity: NOTIFICATION_RELATED_ENTITIES.SERVICE_BILL,
        relatedId: bill.id,
        url: `${frontendUrl}/tenant/service-bills`,
      });

      await this.prisma.serviceBillSplit.update({
        where: { id: split.id },
        data: { notifiedAt: now },
      });
    }

    const updated = await this.prisma.serviceBill.update({
      where: { id: bill.id },
      data: { status: SERVICE_BILL_STATUSES.NOTIFIED },
      include: { splits: true },
    });

    if (pendingSplits.length > 0) {
      await this.timelineService.record({
        propertyId: bill.propertyId,
        type: SERVICE_BILL_TIMELINE_EVENT_TYPES.SERVICE_BILL_NOTIFIED,
        title: 'Arrendatarios notificados de su parte del servicio',
        description: `Se notificó a ${pendingSplits.length} arrendatario(s) su parte del recibo de ${label}`,
        metadata: { serviceBillId: bill.id, notifiedCount: pendingSplits.length },
      });
    }

    return this.withSignedPhoto(updated);
  }

  // ─── Cálculo de splits (privado) ───────────────────────────────────────

  private async computeSplits(property: Property, totalAmount: number): Promise<ComputedSplit[]> {
    switch (property.serviceMode) {
      case ServiceMode.SHARED_PERSONS:
        return this.computeSharedPersonsSplit(property.id, totalAmount);

      case ServiceMode.INDEPENDENT:
        return this.computeIndependentSplit(property.id, totalAmount);

      case ServiceMode.SINGLE:
      default:
        return [await this.computeSingleSplit(property.id, totalAmount)];
    }
  }

  private async computeSingleSplit(
    propertyId: string,
    totalAmount: number,
  ): Promise<ComputedSplit> {
    const contract = await this.findSingleActiveContractOrFail(propertyId);
    return {
      tenantId: contract.tenantId,
      unitName: SINGLE_SPLIT_UNIT_NAME,
      persons: 1,
      amount: totalAmount,
    };
  }

  private async computeSharedPersonsSplit(
    propertyId: string,
    totalAmount: number,
  ): Promise<ComputedSplit[]> {
    const units = await this.findActiveServiceUnits(propertyId);

    if (units.length === 0) {
      throw new ConflictException(
        'Configura las unidades de servicio (personas por contrato) de este inmueble antes de dividir el recibo',
      );
    }

    return this.distributeByPersons(units, totalAmount);
  }

  private async computeIndependentSplit(
    propertyId: string,
    totalAmount: number,
  ): Promise<ComputedSplit[]> {
    const units = await this.findActiveServiceUnits(propertyId);

    if (units.length === 0) {
      // Sin unidades configuradas no hay noción de "unidad independiente":
      // se comporta como SINGLE (decisión documentada en el encabezado del
      // método `split`).
      return [await this.computeSingleSplit(propertyId, totalAmount)];
    }

    if (units.length === 1) {
      const unit = units[0];
      return [
        {
          tenantId: unit.contract.tenantId,
          unitName: unit.unitName,
          persons: unit.persons,
          amount: totalAmount,
        },
      ];
    }

    throw new ConflictException(
      'Cada unidad tiene su propio recibo: sube un recibo independiente por cada unidad de este inmueble',
    );
  }

  /**
   * Reparto proporcional a `persons`, redondeado hacia abajo a entero, con
   * el residuo (por el redondeo) asignado íntegro a la unidad con más
   * personas — garantiza que la suma de los splits sea siempre exactamente
   * `totalAmount` (sección 7: "redondeo a entero con ajuste del residuo al
   * mayor").
   */
  private distributeByPersons(
    units: ServiceUnitWithContract[],
    totalAmount: number,
  ): ComputedSplit[] {
    const totalPersons = units.reduce((sum, unit) => sum + unit.persons, 0);

    const shares = units.map((unit) => ({
      unit,
      amount: Math.floor((totalAmount * unit.persons) / totalPersons),
    }));

    const assigned = shares.reduce((sum, share) => sum + share.amount, 0);
    const remainder = totalAmount - assigned;

    if (remainder > 0) {
      let largestIndex = 0;
      for (let i = 1; i < shares.length; i += 1) {
        if (shares[i].unit.persons > shares[largestIndex].unit.persons) {
          largestIndex = i;
        }
      }
      shares[largestIndex].amount += remainder;
    }

    return shares.map((share) => ({
      tenantId: share.unit.contract.tenantId,
      unitName: share.unit.unitName,
      persons: share.unit.persons,
      amount: share.amount,
    }));
  }

  private async findSingleActiveContractOrFail(propertyId: string): Promise<Contract> {
    const contract = await this.prisma.contract.findFirst({
      where: { propertyId, status: { in: [...BILLABLE_CONTRACT_STATUSES] } },
    });

    if (!contract) {
      throw new ConflictException(
        'Este inmueble no tiene un contrato activo para dividir el recibo',
      );
    }

    return contract;
  }

  private async findActiveServiceUnits(propertyId: string): Promise<ServiceUnitWithContract[]> {
    return this.prisma.serviceUnit.findMany({
      where: { contract: { propertyId, status: { in: [...BILLABLE_CONTRACT_STATUSES] } } },
      include: { contract: true },
      orderBy: { createdAt: 'asc' },
    });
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

  private async canView(requester: AuthenticatedUser, property: Property): Promise<boolean> {
    switch (requester.role) {
      case UserRole.LANDLORD:
        return property.landlordId === requester.id;

      case UserRole.AGENCY_ADMIN:
        return requester.agencyId !== null && requester.agencyId === property.agencyId;

      case UserRole.AGENT:
        return (
          requester.agencyId !== null &&
          requester.agencyId === property.agencyId &&
          property.landlordId === requester.id
        );

      case UserRole.TENANT: {
        const contract = await this.prisma.contract.findFirst({
          where: {
            propertyId: property.id,
            tenantId: requester.id,
            status: { in: [...ACTIVE_CONTRACT_STATUSES] },
          },
          select: { id: true },
        });
        return Boolean(contract);
      }

      default:
        return false;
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

  private async findServiceBillOrFail(id: string): Promise<ServiceBillWithRelations> {
    const bill = await this.prisma.serviceBill.findUnique({
      where: { id },
      include: { splits: true, property: true },
    });

    if (!bill) {
      throw new NotFoundException('El recibo de servicio no existe');
    }

    return bill;
  }

  private async uploadPhoto(billId: string, file: Express.Multer.File): Promise<string> {
    const storagePath = `service-bills/${billId}/${randomUUID()}${this.resolveExtension(file)}`;
    await this.storageService.upload(storagePath, file.buffer, file.mimetype);
    return storagePath;
  }

  private resolveExtension(file: Express.Multer.File): string {
    return EXTENSION_BY_MIMETYPE[file.mimetype] ?? '.jpg';
  }

  private currentPeriod(date: Date): string {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  /**
   * Valida `analysis.dueDate` (ver el comentario de las constantes de
   * validación de IA, arriba). `aiDueDate` (columna `DateTime?`) se guarda
   * si el string parsea a una fecha real, sin importar si es razonable.
   * `dueDate` (columna oficial) además debe caer dentro de un rango
   * razonable (hoy ± `AI_DUE_DATE_RANGE_YEARS` año) — de lo contrario queda
   * `undefined` (no se copia, Prisma no toca el valor existente).
   */
  private resolveAiDueDate(rawDueDate: string): {
    aiDueDate: Date | null;
    dueDate: Date | undefined;
  } {
    const parsed = new Date(rawDueDate);

    if (Number.isNaN(parsed.getTime())) {
      return { aiDueDate: null, dueDate: undefined };
    }

    const now = new Date();
    const minDueDate = new Date(now);
    minDueDate.setUTCFullYear(minDueDate.getUTCFullYear() - AI_DUE_DATE_RANGE_YEARS);
    const maxDueDate = new Date(now);
    maxDueDate.setUTCFullYear(maxDueDate.getUTCFullYear() + AI_DUE_DATE_RANGE_YEARS);

    const isReasonable =
      parsed.getTime() >= minDueDate.getTime() && parsed.getTime() <= maxDueDate.getTime();

    return { aiDueDate: parsed, dueDate: isReasonable ? parsed : undefined };
  }

  /**
   * Valida `analysis.period` contra `PERIOD_REGEX` (`YYYY-MM`, mismo formato
   * que `Payment.period`). `aiPeriod` siempre se guarda crudo (columna
   * `String?`, siempre representable); `billingPeriod` (columna oficial)
   * solo si cumple el formato.
   */
  private resolveBillingPeriod(rawPeriod: string): string | undefined {
    return PERIOD_REGEX.test(rawPeriod) ? rawPeriod : undefined;
  }

  /**
   * Valida `analysis.amount`. `aiAmount` (columna `Int?`) solo es
   * representable si es un entero (Prisma rechaza decimales en un `Int`) —
   * si no lo es, se guarda `null`. `totalAmount` (columna oficial) además
   * debe ser positivo y menor a `MAX_TOTAL_AMOUNT`.
   */
  private resolveAiAmount(rawAmount: number): {
    aiAmount: number | null;
    totalAmount: number | undefined;
  } {
    const isRepresentableAsInt = Number.isInteger(rawAmount);
    const aiAmount = isRepresentableAsInt ? rawAmount : null;

    const isValidTotalAmount =
      isRepresentableAsInt && rawAmount > 0 && rawAmount < MAX_TOTAL_AMOUNT;

    return { aiAmount, totalAmount: isValidTotalAmount ? rawAmount : undefined };
  }

  /**
   * Transforma `ServiceBill.photoUrl` (PATH del bucket) a una URL firmada al
   * vuelo (regla absoluta #9), mismo patrón que
   * `InventoryService.withSignedItemPhoto`.
   */
  private async withSignedPhoto<T extends ServiceBill>(bill: T): Promise<T> {
    const signedUrl = await this.storageService.getSignedUrl(bill.photoUrl);
    return { ...bill, photoUrl: signedUrl };
  }
}
