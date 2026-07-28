import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MaintenanceRequest,
  MaintenanceStatus,
  MaintenanceStatusHistory,
  MaintenanceUrgency,
  NotificationChannel,
  Prisma,
  Property,
  UserRole,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { AiService } from '../ai/ai.service';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { ACTIVE_CONTRACT_STATUSES } from '../common/constants/contract.constants';
import {
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_STATUS_ORDER,
  MAINTENANCE_TIMELINE_EVENT_TYPES,
  MAINTENANCE_URGENCY_LABELS,
} from '../common/constants/maintenance.constants';
import {
  NOTIFICATION_RELATED_ENTITIES,
  NOTIFICATION_TYPES,
} from '../common/constants/notification.constants';
import { AppConfig } from '../config/configuration';
import { MailService } from '../notifications/mail/mail.service';
import { maintenanceReportTemplate } from '../notifications/mail/templates/maintenance-report.template';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { TimelineService } from '../timeline/timeline.service';
import { CreateMaintenanceRequestDto } from './dto/create-maintenance-request.dto';
import { ListMaintenanceQueryDto } from './dto/list-maintenance-query.dto';
import { UpdateMaintenanceStatusDto } from './dto/update-maintenance-status.dto';

export type MaintenanceRequestWithHistory = MaintenanceRequest & {
  statusHistory: MaintenanceStatusHistory[];
};
type MaintenanceRequestWithRelations = MaintenanceRequestWithHistory & { property: Property };

export interface PaginatedMaintenanceRequests {
  items: MaintenanceRequest[];
  total: number;
  page: number;
  limit: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

const EXTENSION_BY_MIMETYPE: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

/**
 * `/api/maintenance` — reportes de mantenimiento con análisis automático de
 * IA (sección 7, Bloque 10). Mismo patrón de ownership/visibilidad que
 * `ServiceBillsService`, aplicado sobre `MaintenanceRequest -> Property`.
 */
@Injectable()
export class MaintenanceService {
  private readonly logger = new Logger(MaintenanceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly timelineService: TimelineService,
    private readonly aiService: AiService,
    private readonly mailService: MailService,
    private readonly notificationsService: NotificationsService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  /**
   * POST /api/maintenance — [landlord dueño, staff de agencia, o tenant con
   * contrato activo sobre el inmueble] reporta un daño con 1 a 5 fotos
   * (validadas en el controller) a `maintenance/[requestId]/` (sección 9.2)
   * y dispara el análisis automático y síncrono de IA (sección 9.3).
   *
   * Huevo-gallina (documentado, mismo patrón que
   * `ServiceBillsService.create`): el path de storage necesita el `id` del
   * reporte (que solo existe tras crearlo), así que se crea primero con
   * `photos: []` y se actualiza con los paths ya subidos.
   *
   * Si el análisis de IA falla (red, respuesta inválida, etc.) no se pierde
   * el reporte: queda en `REPORTED` sin los campos `ai*`, listo para que el
   * arrendador/staff lo revise manualmente — el fallo se registra en el
   * logger pero nunca se propaga al cliente.
   */
  async create(
    requester: AuthenticatedUser,
    dto: CreateMaintenanceRequestDto,
    files: Express.Multer.File[],
  ): Promise<MaintenanceRequestWithHistory> {
    const property = await this.findPropertyOrFail(dto.propertyId);

    if (!(await this.canView(requester, property))) {
      throw new ForbiddenException('No tienes permiso para reportar daños en este inmueble');
    }

    if (!files || files.length === 0) {
      throw new BadRequestException('Debes adjuntar al menos una foto del daño');
    }

    const request = await this.prisma.maintenanceRequest.create({
      data: {
        propertyId: property.id,
        reportedById: requester.id,
        photos: [],
        description: dto.description,
        urgencyReported: dto.urgencyReported,
      },
    });

    const photoPaths: string[] = [];
    for (const file of files) {
      const storagePath = `maintenance/${request.id}/${randomUUID()}${this.resolveExtension(file)}`;
      await this.storageService.upload(storagePath, file.buffer, file.mimetype);
      photoPaths.push(storagePath);
    }

    await this.prisma.maintenanceRequest.update({
      where: { id: request.id },
      data: { photos: photoPaths },
    });

    try {
      const images = files.map((file) => ({
        base64: file.buffer.toString('base64'),
        mimeType: file.mimetype,
      }));
      const analysis = await this.aiService.analyzeMaintenance(
        dto.description,
        images,
        dto.urgencyReported,
      );

      await this.prisma.maintenanceRequest.update({
        where: { id: request.id },
        data: {
          aiDiagnosis: analysis.diagnosis,
          aiUrgencyAdjusted: analysis.urgencyAdjusted,
          aiUrgencyReason: analysis.urgencyReason,
          aiPossibleCause: analysis.possibleCause,
          aiResponsibility: analysis.responsibility,
          aiTechnicianType: analysis.technicianType,
          aiSolutions: analysis.solutions as unknown as Prisma.InputJsonValue,
          aiAnalyzedAt: new Date(),
        },
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo analizar el reporte de mantenimiento ${request.id} con IA; queda "REPORTED" sin análisis: ` +
          (error instanceof Error ? error.message : String(error)),
      );
    }

    await this.prisma.maintenanceStatusHistory.create({
      data: {
        requestId: request.id,
        status: MaintenanceStatus.REPORTED,
        updatedById: requester.id,
        note: 'Reporte creado',
      },
    });

    await this.timelineService.record({
      propertyId: property.id,
      type: MAINTENANCE_TIMELINE_EVENT_TYPES.MAINTENANCE_REPORTED,
      title: 'Daño reportado',
      description: `Se reportó un daño con urgencia ${MAINTENANCE_URGENCY_LABELS[dto.urgencyReported]}`,
      metadata: { maintenanceRequestId: request.id },
    });

    const full = await this.findRequestOrFail(request.id);
    await this.notifyReport(full, property, requester.role);

    return this.refetch(request.id);
  }

  /** GET /api/maintenance/property/:propertyId — filtros por urgencia efectiva y estado, paginado. */
  async findByProperty(
    requester: AuthenticatedUser,
    propertyId: string,
    query: ListMaintenanceQueryDto,
  ): Promise<PaginatedMaintenanceRequests> {
    const property = await this.findPropertyOrFail(propertyId);

    if (!(await this.canView(requester, property))) {
      throw new ForbiddenException(
        'No tienes permiso para ver los reportes de mantenimiento de este inmueble',
      );
    }

    return this.paginate({ propertyId: property.id }, query);
  }

  /**
   * GET /api/maintenance — extensión de la sección 7 requerida por las
   * pantallas de lista global de la sección 8 (`/landlord/maintenance` y
   * `/tenant/maintenance`): reportes visibles según el rol del requester,
   * con los mismos filtros que `findByProperty` (sección 8.2/8.3). No
   * declarado explícitamente en la lista de endpoints de la sección 7 (que
   * solo define `GET /property/:propertyId`), pero necesario para que esas
   * pantallas puedan listar reportes de más de un inmueble a la vez — mismo
   * criterio que `PropertiesService.findMany`/`PaymentsService.findMany`.
   */
  async findMany(
    requester: AuthenticatedUser,
    query: ListMaintenanceQueryDto,
  ): Promise<PaginatedMaintenanceRequests> {
    return this.paginate(this.buildRoleWhere(requester), query);
  }

  /** GET /api/maintenance/:id — detalle con análisis IA, fotos firmadas y `statusHistory` ordenado. */
  async findOne(requester: AuthenticatedUser, id: string): Promise<MaintenanceRequestWithHistory> {
    const request = await this.findRequestOrFail(id);

    if (!(await this.canViewRequest(requester, request))) {
      throw new ForbiddenException('No tienes permiso para ver este reporte de mantenimiento');
    }

    return this.withSignedPhotos(request);
  }

  /**
   * PATCH /api/maintenance/:id/status — landlord/staff del inmueble siempre
   * pueden. El arrendatario que reportó el daño solo puede marcarlo
   * `SOLVED` (confirmación de resolución) — interpretación de "solo el que
   * recibe el servicio" (sección 8.3): quien reportó el daño es quien lo
   * vive y por tanto quien confirma que el servicio de mantenimiento quedó
   * resuelto; no se le permite mover el reporte a estados intermedios
   * (`IN_REVIEW`/`IN_PROGRESS`), que son responsabilidad de quien gestiona
   * la reparación (landlord/staff).
   *
   * Transiciones solo hacia adelante (`MAINTENANCE_STATUS_ORDER`): se
   * permite saltar estados, pero nunca retroceder ni repetir el estado
   * actual, y `SOLVED` es terminal — cualquier intento desde ahí es 409.
   */
  async updateStatus(
    requester: AuthenticatedUser,
    id: string,
    dto: UpdateMaintenanceStatusDto,
  ): Promise<MaintenanceRequestWithHistory> {
    const request = await this.findRequestOrFail(id);
    const canManage = this.canManageProperty(requester, request.property);
    const isReporterConfirmingSolved =
      requester.role === UserRole.TENANT &&
      requester.id === request.reportedById &&
      dto.status === MaintenanceStatus.SOLVED;

    if (!canManage && !isReporterConfirmingSolved) {
      throw new ForbiddenException('No tienes permiso para actualizar el estado de este reporte');
    }

    this.assertForwardTransition(request.status, dto.status);

    await this.prisma.$transaction([
      this.prisma.maintenanceRequest.update({ where: { id }, data: { status: dto.status } }),
      this.prisma.maintenanceStatusHistory.create({
        data: { requestId: id, status: dto.status, updatedById: requester.id, note: dto.note },
      }),
    ]);

    await this.timelineService.record({
      propertyId: request.propertyId,
      type: MAINTENANCE_TIMELINE_EVENT_TYPES.MAINTENANCE_STATUS_UPDATED,
      title: 'Estado del reporte de mantenimiento actualizado',
      description: `El estado cambió a "${MAINTENANCE_STATUS_LABELS[dto.status]}"${dto.note ? `: ${dto.note}` : ''}`,
      metadata: { maintenanceRequestId: id, from: request.status, to: dto.status },
    });

    await this.notifyStatusChange(request, dto.status, requester.role, dto.note);

    return this.refetch(id);
  }

  /**
   * POST /api/maintenance/:id/photos — agrega fotos adicionales (mismas
   * reglas de subida que `create`). Permitido para el reportero o para
   * landlord/staff del inmueble, y solo mientras el reporte no esté `SOLVED`
   * (sección 7).
   */
  async addPhotos(
    requester: AuthenticatedUser,
    id: string,
    files: Express.Multer.File[],
  ): Promise<MaintenanceRequestWithHistory> {
    const request = await this.findRequestOrFail(id);
    const canManage = this.canManageProperty(requester, request.property);
    const isReporter = requester.id === request.reportedById;

    if (!canManage && !isReporter) {
      throw new ForbiddenException('No tienes permiso para agregar fotos a este reporte');
    }

    if (request.status === MaintenanceStatus.SOLVED) {
      throw new ConflictException('No puedes agregar fotos a un reporte que ya fue resuelto');
    }

    if (!files || files.length === 0) {
      throw new BadRequestException('Debes adjuntar al menos una foto');
    }

    const uploadedPaths: string[] = [];
    for (const file of files) {
      const storagePath = `maintenance/${request.id}/${randomUUID()}${this.resolveExtension(file)}`;
      await this.storageService.upload(storagePath, file.buffer, file.mimetype);
      uploadedPaths.push(storagePath);
    }

    await this.prisma.maintenanceRequest.update({
      where: { id },
      data: { photos: { push: uploadedPaths } },
    });

    await this.timelineService.record({
      propertyId: request.propertyId,
      type: MAINTENANCE_TIMELINE_EVENT_TYPES.MAINTENANCE_PHOTOS_ADDED,
      title: 'Fotos agregadas al reporte de mantenimiento',
      description: `Se agregaron ${uploadedPaths.length} foto(s) al reporte`,
      metadata: { maintenanceRequestId: id, photos: uploadedPaths },
    });

    return this.refetch(id);
  }

  // ─── Listado (privado) ────────────────────────────────────────────────

  private async paginate(
    scopeWhere: Prisma.MaintenanceRequestWhereInput,
    query: ListMaintenanceQueryDto,
  ): Promise<PaginatedMaintenanceRequests> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const where: Prisma.MaintenanceRequestWhereInput = {
      AND: [
        scopeWhere,
        query.status ? { status: query.status } : {},
        query.urgency ? this.buildUrgencyWhere(query.urgency) : {},
      ],
    };

    const [items, total] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.maintenanceRequest.count({ where }),
    ]);

    return {
      items: await Promise.all(items.map((request) => this.withSignedPhotos(request))),
      total,
      page,
      limit,
    };
  }

  /**
   * Filtro por urgencia "efectiva" (sección 7): `aiUrgencyAdjusted` cuando
   * ya hay análisis de IA, o `urgencyReported` cuando todavía no lo hay.
   */
  private buildUrgencyWhere(urgency: MaintenanceUrgency): Prisma.MaintenanceRequestWhereInput {
    return {
      OR: [
        { aiUrgencyAdjusted: urgency },
        { AND: [{ aiUrgencyAdjusted: null }, { urgencyReported: urgency }] },
      ],
    };
  }

  private buildRoleWhere(requester: AuthenticatedUser): Prisma.MaintenanceRequestWhereInput {
    switch (requester.role) {
      case UserRole.LANDLORD:
        return { property: { landlordId: requester.id } };

      case UserRole.TENANT:
        return {
          OR: [
            { reportedById: requester.id },
            {
              property: {
                contracts: {
                  some: { tenantId: requester.id, status: { in: [...ACTIVE_CONTRACT_STATUSES] } },
                },
              },
            },
          ],
        };

      case UserRole.AGENCY_ADMIN:
        if (!requester.agencyId) {
          throw new ForbiddenException('No perteneces a ninguna agencia');
        }
        return { property: { agencyId: requester.agencyId } };

      case UserRole.AGENT:
        if (!requester.agencyId) {
          throw new ForbiddenException('No perteneces a ninguna agencia');
        }
        return { property: { agencyId: requester.agencyId, landlordId: requester.id } };

      default:
        return { id: '__unreachable__' };
    }
  }

  // ─── Notificaciones (privado) ─────────────────────────────────────────

  /**
   * Notifica al reporte recién creado con la plantilla `maintenance-report`
   * de la sección 9.4 (email con plantilla específica + push vía
   * `notify()`, mismo patrón que `ContractsService.send`).
   */
  private async notifyReport(
    request: MaintenanceRequestWithRelations,
    property: Property,
    reporterRole: UserRole,
  ): Promise<void> {
    const recipientId = await this.resolveCounterpartyId(
      property,
      request.reportedById,
      reporterRole,
    );

    if (!recipientId) {
      this.logger.warn(
        `No se encontró destinatario para notificar el reporte de mantenimiento ${request.id} (sin contrato activo)`,
      );
      return;
    }

    const recipient = await this.prisma.user.findUnique({ where: { id: recipientId } });
    if (!recipient) {
      return;
    }

    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const portal = recipient.role === UserRole.TENANT ? 'tenant' : 'landlord';
    const reportUrl = `${frontendUrl}/${portal}/maintenance/${request.id}`;

    const { subject, html } = maintenanceReportTemplate({
      recipientName: recipient.name,
      propertyName: property.name,
      propertyAddress: property.address,
      description: request.description,
      urgencyLabel: MAINTENANCE_URGENCY_LABELS[request.urgencyReported],
      reportUrl,
    });
    const emailSent = await this.mailService.send({ to: recipient.email, subject, html });

    const notificationParams = {
      type: NOTIFICATION_TYPES.MAINTENANCE_REPORTED,
      title: subject,
      body: `Se reportó un daño en ${property.name} con urgencia ${MAINTENANCE_URGENCY_LABELS[request.urgencyReported]}.`,
      relatedEntity: NOTIFICATION_RELATED_ENTITIES.MAINTENANCE,
      relatedId: request.id,
    };
    await this.notificationsService.recordEmailResult(recipient.id, notificationParams, emailSent);
    await this.notificationsService.notify(
      recipient.id,
      { ...notificationParams, url: reportUrl },
      [NotificationChannel.PUSH],
    );
  }

  /**
   * Notifica un cambio de estado a la contraparte de quien lo hizo (sección
   * 7). Sin plantilla específica en la sección 9.4 — usa `notify()` con
   * ambos canales (push + email genérico), mismo criterio que
   * `ServiceBillsService.notify`.
   */
  private async notifyStatusChange(
    request: MaintenanceRequestWithRelations,
    newStatus: MaintenanceStatus,
    actorRole: UserRole,
    note: string | undefined,
  ): Promise<void> {
    const recipientId = await this.resolveCounterpartyId(
      request.property,
      request.reportedById,
      actorRole,
    );

    if (!recipientId) {
      return;
    }

    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const recipient = await this.prisma.user.findUnique({ where: { id: recipientId } });
    if (!recipient) {
      return;
    }

    const portal = recipient.role === UserRole.TENANT ? 'tenant' : 'landlord';
    const statusLabel = MAINTENANCE_STATUS_LABELS[newStatus];

    await this.notificationsService.notify(recipientId, {
      type: NOTIFICATION_TYPES.MAINTENANCE_STATUS_UPDATED,
      title: `Reporte de mantenimiento actualizado: ${statusLabel}`,
      body:
        `El reporte de mantenimiento de ${request.property.name} pasó a "${statusLabel}"` +
        (note ? `: ${note}` : '.'),
      relatedEntity: NOTIFICATION_RELATED_ENTITIES.MAINTENANCE,
      relatedId: request.id,
      url: `${frontendUrl}/${portal}/maintenance/${request.id}`,
    });
  }

  /**
   * Resuelve el destinatario de una notificación relativa a un reporte de
   * mantenimiento, en función del rol de quien acaba de actuar (`actorRole`,
   * quien reporta al crear o quien actualiza el estado):
   *  - Si actuó un `TENANT`: la contraparte es quien gestiona el inmueble
   *    (`property.landlordId` — dueño individual, o el staff de agencia que
   *    lo creó, ver `PropertiesService.resolveOwnership`).
   *  - Si actuó `LANDLORD`/`AGENCY_ADMIN`/`AGENT`: la contraparte es el
   *    arrendatario — preferentemente quien reportó el daño (si es tenant),
   *    o si no, el tenant del contrato activo del inmueble. `null` si no hay
   *    ningún tenant identificable (p. ej. el inmueble no tiene contrato
   *    activo y quien reportó tampoco es tenant) — el llamador lo trata como
   *    "sin destinatario", nunca lanza.
   */
  private async resolveCounterpartyId(
    property: Property,
    reportedById: string,
    actorRole: UserRole,
  ): Promise<string | null> {
    if (actorRole === UserRole.TENANT) {
      return property.landlordId;
    }

    const reporter = await this.prisma.user.findUnique({
      where: { id: reportedById },
      select: { id: true, role: true },
    });

    if (reporter?.role === UserRole.TENANT) {
      return reporter.id;
    }

    const contract = await this.prisma.contract.findFirst({
      where: { propertyId: property.id, status: { in: [...ACTIVE_CONTRACT_STATUSES] } },
      orderBy: { createdAt: 'desc' },
    });

    return contract?.tenantId ?? null;
  }

  // ─── Transiciones de estado (privado) ─────────────────────────────────

  private assertForwardTransition(current: MaintenanceStatus, next: MaintenanceStatus): void {
    if (current === MaintenanceStatus.SOLVED) {
      throw new ConflictException(
        'Este reporte ya fue marcado como resuelto; no se puede cambiar su estado',
      );
    }

    const currentIndex = MAINTENANCE_STATUS_ORDER.indexOf(current);
    const nextIndex = MAINTENANCE_STATUS_ORDER.indexOf(next);

    if (nextIndex <= currentIndex) {
      throw new ConflictException(
        'El estado de un reporte de mantenimiento solo puede avanzar, nunca retroceder',
      );
    }
  }

  // ─── Ownership (sección 6, mismo criterio que ServiceBillsService) ────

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

  /**
   * Visibilidad de un reporte puntual (`GET /:id`): además del `canView`
   * sobre el inmueble, quien lo reportó siempre puede verlo — así un tenant
   * conserva acceso a su propio reporte aunque su contrato ya no esté activo
   * (p. ej. terminó tras resolverse el daño).
   */
  private async canViewRequest(
    requester: AuthenticatedUser,
    request: MaintenanceRequestWithRelations,
  ): Promise<boolean> {
    if (request.reportedById === requester.id) {
      return true;
    }
    return this.canView(requester, request.property);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────

  private async findPropertyOrFail(id: string): Promise<Property> {
    const property = await this.prisma.property.findUnique({ where: { id } });
    if (!property) {
      throw new NotFoundException('El inmueble no existe');
    }
    return property;
  }

  private async findRequestOrFail(id: string): Promise<MaintenanceRequestWithRelations> {
    const request = await this.prisma.maintenanceRequest.findUnique({
      where: { id },
      include: { property: true, statusHistory: { orderBy: { createdAt: 'asc' } } },
    });

    if (!request) {
      throw new NotFoundException('El reporte de mantenimiento no existe');
    }

    return request;
  }

  /** Re-lee un reporte ya validado (ownership) y le firma las fotos — evita repetir la verificación de permisos. */
  private async refetch(id: string): Promise<MaintenanceRequestWithHistory> {
    const request = await this.findRequestOrFail(id);
    return this.withSignedPhotos(request);
  }

  private resolveExtension(file: Express.Multer.File): string {
    return EXTENSION_BY_MIMETYPE[file.mimetype] ?? '.jpg';
  }

  /**
   * Transforma `MaintenanceRequest.photos` (PATHS del bucket) a URLs
   * firmadas al vuelo (regla absoluta #9), mismo patrón que
   * `ServiceBillsService.withSignedPhoto`.
   */
  private async withSignedPhotos<T extends MaintenanceRequest>(request: T): Promise<T> {
    if (request.photos.length === 0) {
      return request;
    }

    const signedPhotos = await Promise.all(
      request.photos.map((path) => this.storageService.getSignedUrl(path)),
    );
    return { ...request, photos: signedPhotos };
  }
}
