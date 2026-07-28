import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Contract, Property, TenantReview, UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import {
  NOTIFICATION_RELATED_ENTITIES,
  NOTIFICATION_TYPES,
} from '../common/constants/notification.constants';
import {
  REVIEWABLE_CONTRACT_STATUSES,
  REVIEW_TIMELINE_EVENT_TYPES,
} from '../common/constants/review.constants';
import { AppConfig } from '../config/configuration';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { TimelineService } from '../timeline/timeline.service';
import { CreateReviewDto } from './dto/create-review.dto';

type ContractWithProperty = Contract & { property: Property };

/** Ítem de la lista de `GET /api/reviews/tenant/:tenantId` (sección 7, Bloque 12). */
export interface TenantReviewListItem {
  id: string;
  paymentScore: number;
  careScore: number;
  communicationScore: number;
  averageScore: number;
  comment: string | null;
  createdAt: Date;
  landlordName: string;
  property: { id: string; name: string; city: string };
  period: { startDate: Date; endDate: Date };
}

/**
 * Perfil de calificaciones de un arrendatario (`GET /api/reviews/tenant/:tenantId`).
 * Ver documentación de `ReviewsService.findByTenant` sobre la decisión de
 * visibilidad: es el "perfil verificado" que el tenant comparte para
 * aplicar a nuevos arriendos.
 */
export interface TenantReviewProfile {
  tenantId: string;
  totalReviews: number;
  averageScore: number | null;
  averagePaymentScore: number | null;
  averageCareScore: number | null;
  averageCommunicationScore: number | null;
  reviews: TenantReviewListItem[];
}

const SCORE_ROUND_FACTOR = 100;

/**
 * `/api/reviews` — reseñas de arrendatarios al terminar contrato (sección 7,
 * Bloque 12). Mismo patrón de ownership/timeline que `ContractsService` y
 * `MaintenanceService`.
 */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly timelineService: TimelineService,
    private readonly notificationsService: NotificationsService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  /**
   * POST /api/reviews — [LANDLORD, AGENCY_ADMIN, AGENT] califica al
   * arrendatario de un contrato ya cerrado (`REVIEWABLE_CONTRACT_STATUSES`:
   * `TERMINATED` o `EXPIRED`; 409 si el contrato sigue activo o en
   * cualquier otro estado).
   *
   * `tenantId`/`landlordId` de la reseña se derivan SIEMPRE de
   * `contract.tenantId`/`contract.landlordId` — nunca del `requester` que
   * hace la petición. Esto es intencional: un `AGENT`/`AGENCY_ADMIN` puede
   * ser quien registra la calificación (staff del inmueble), pero la
   * reseña se atribuye al `landlord` dueño del contrato, no a quien la
   * escribió — igual que el resto del dominio (`Contract.landlordId` es el
   * arrendador de negocio, el staff solo actúa en su nombre).
   *
   * Una sola reseña por contrato (409 si ya existe) — el schema (sección 5)
   * no declara `contractId` como `@unique` en `TenantReview` (regla
   * absoluta #1), así que la unicidad se valida a nivel de aplicación,
   * mismo criterio que `PushSubscription.endpoint` en `NotificationsService`.
   */
  async create(requester: AuthenticatedUser, dto: CreateReviewDto): Promise<TenantReview> {
    const contract = await this.findContractOrFail(dto.contractId);

    if (!this.canManageContract(requester, contract)) {
      throw new ForbiddenException(
        'Solo el arrendador o el personal de la agencia pueden calificar al arrendatario',
      );
    }

    if (!REVIEWABLE_CONTRACT_STATUSES.includes(contract.status)) {
      throw new ConflictException('Solo puedes calificar al terminar el contrato');
    }

    const existing = await this.prisma.tenantReview.findFirst({
      where: { contractId: contract.id },
    });
    if (existing) {
      throw new ConflictException('Ya calificaste al arrendatario de este contrato');
    }

    const averageScore = this.computeAverage(
      dto.paymentScore,
      dto.careScore,
      dto.communicationScore,
    );

    const review = await this.prisma.tenantReview.create({
      data: {
        contractId: contract.id,
        landlordId: contract.landlordId,
        tenantId: contract.tenantId,
        paymentScore: dto.paymentScore,
        careScore: dto.careScore,
        communicationScore: dto.communicationScore,
        averageScore,
        comment: dto.comment,
      },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: REVIEW_TIMELINE_EVENT_TYPES.TENANT_REVIEWED,
      title: 'Arrendatario calificado',
      description: `${requester.name} calificó al arrendatario al finalizar el contrato (promedio ${averageScore.toFixed(2)}/5)`,
      metadata: {
        contractId: contract.id,
        tenantId: contract.tenantId,
        reviewId: review.id,
        averageScore,
      },
    });

    await this.notifyTenant(review, contract);

    return review;
  }

  /**
   * GET /api/reviews/tenant/:tenantId — perfil de calificaciones de un
   * arrendatario (sección 7, Bloque 12).
   *
   * Decisión de visibilidad (sección 8.3: "Compartir perfil de arrendatario
   * verificado"): accesible por el propio tenant (para ver/compartir su
   * historial) y por CUALQUIER `LANDLORD`/`AGENCY_ADMIN`/`AGENT` autenticado
   * — no solo quienes tuvieron un contrato con él — porque el objetivo del
   * producto es que este perfil sirva como referencia verificable al aplicar
   * a un arriendo nuevo, antes de que exista ninguna relación contractual
   * entre ese arrendador y ese arrendatario. Un `TENANT` distinto al dueño
   * del perfil recibe 403 (no es información pública, solo "verificable por
   * arrendadores").
   *
   * No se expone información sensible del arrendador (email, teléfono):
   * solo su nombre, igual que el resto de datos "de contraparte" que ya
   * viajan en otros módulos (p. ej. `reportedBy` en mantenimiento).
   */
  async findByTenant(requester: AuthenticatedUser, tenantId: string): Promise<TenantReviewProfile> {
    const tenant = await this.prisma.user.findUnique({ where: { id: tenantId } });
    if (!tenant || tenant.role !== UserRole.TENANT) {
      throw new NotFoundException('El arrendatario no existe');
    }

    if (requester.role === UserRole.TENANT && requester.id !== tenantId) {
      throw new ForbiddenException(
        'No tienes permiso para ver las calificaciones de otro arrendatario',
      );
    }

    const reviews = await this.prisma.tenantReview.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: {
        landlord: { select: { name: true } },
        contract: {
          select: {
            startDate: true,
            endDate: true,
            property: { select: { id: true, name: true, city: true } },
          },
        },
      },
    });

    const items: TenantReviewListItem[] = reviews.map((review) => ({
      id: review.id,
      paymentScore: review.paymentScore,
      careScore: review.careScore,
      communicationScore: review.communicationScore,
      averageScore: review.averageScore,
      comment: review.comment,
      createdAt: review.createdAt,
      landlordName: review.landlord.name,
      property: review.contract.property,
      period: { startDate: review.contract.startDate, endDate: review.contract.endDate },
    }));

    return {
      tenantId,
      totalReviews: items.length,
      averageScore: this.average(items.map((item) => item.averageScore)),
      averagePaymentScore: this.average(items.map((item) => item.paymentScore)),
      averageCareScore: this.average(items.map((item) => item.careScore)),
      averageCommunicationScore: this.average(items.map((item) => item.communicationScore)),
      reviews: items,
    };
  }

  /**
   * GET /api/reviews/contract/:contractId — reseña de un contrato específico.
   * Ownership: landlord, tenant o staff de la agencia del contrato (mismo
   * criterio que `ContractsService.canView`). 404 si el contrato no ha
   * sido calificado todavía.
   */
  async findByContract(requester: AuthenticatedUser, contractId: string): Promise<TenantReview> {
    const contract = await this.findContractOrFail(contractId);

    if (!this.canViewContract(requester, contract)) {
      throw new ForbiddenException('No tienes permiso para ver la reseña de este contrato');
    }

    const review = await this.prisma.tenantReview.findFirst({ where: { contractId } });
    if (!review) {
      throw new NotFoundException('Este contrato todavía no tiene una reseña');
    }

    return review;
  }

  // ─── Notificaciones (privado) ─────────────────────────────────────────

  private async notifyTenant(review: TenantReview, contract: ContractWithProperty): Promise<void> {
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });

    await this.notificationsService.notify(review.tenantId, {
      type: NOTIFICATION_TYPES.TENANT_REVIEW_RECEIVED,
      title: 'Recibiste una calificación de tu arrendador',
      body: `Tu arrendador te calificó al finalizar el contrato de ${contract.property.name} con un promedio de ${review.averageScore.toFixed(2)}/5.`,
      relatedEntity: NOTIFICATION_RELATED_ENTITIES.TENANT_REVIEW,
      relatedId: review.id,
      url: `${frontendUrl}/tenant/profile`,
    });
  }

  // ─── Cálculos (privado) ────────────────────────────────────────────────

  private computeAverage(
    paymentScore: number,
    careScore: number,
    communicationScore: number,
  ): number {
    const rawAverage = (paymentScore + careScore + communicationScore) / 3;
    return Math.round(rawAverage * SCORE_ROUND_FACTOR) / SCORE_ROUND_FACTOR;
  }

  private average(values: number[]): number | null {
    if (values.length === 0) {
      return null;
    }
    const sum = values.reduce((total, value) => total + value, 0);
    return Math.round((sum / values.length) * SCORE_ROUND_FACTOR) / SCORE_ROUND_FACTOR;
  }

  // ─── Ownership (sección 6, mismo criterio que ContractsService) ───────

  private canManageContract(requester: AuthenticatedUser, contract: ContractWithProperty): boolean {
    if (contract.landlordId === requester.id) {
      return true;
    }

    return (
      (requester.role === UserRole.AGENCY_ADMIN || requester.role === UserRole.AGENT) &&
      requester.agencyId !== null &&
      requester.agencyId === contract.property.agencyId
    );
  }

  private canViewContract(requester: AuthenticatedUser, contract: ContractWithProperty): boolean {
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

  // ─── Helpers ──────────────────────────────────────────────────────────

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
}
