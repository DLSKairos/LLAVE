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
  NotificationChannel,
  Payment,
  PaymentStatus,
  Prisma,
  Property,
  User,
  UserRole,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { formatCurrency, formatPeriod } from '@llave/shared';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import {
  NOTIFICATION_RELATED_ENTITIES,
  NOTIFICATION_TYPES,
} from '../common/constants/notification.constants';
import { PAYMENT_TIMELINE_EVENT_TYPES } from '../common/constants/payment-timeline.constants';
import { AppConfig } from '../config/configuration';
import { MailService } from '../notifications/mail/mail.service';
import { paymentConfirmedTemplate } from '../notifications/mail/templates/payment-confirmed.template';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { TimelineService } from '../timeline/timeline.service';
import { EpaycoService } from './epayco.service';
import { GenerateBulkPaymentDto } from './dto/generate-bulk-payment.dto';
import { GeneratePaymentDto } from './dto/generate-payment.dto';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto';
import { PayPaymentDto } from './dto/pay-payment.dto';
import { ReceiptPdfService } from './receipt-pdf.service';

type ContractWithProperty = Contract & { property: Property };
export type PaymentWithContract = Payment & { contract: ContractWithProperty };

export interface PaginatedPayments {
  items: Payment[];
  total: number;
  page: number;
  limit: number;
}

export interface GenerateBulkResult {
  created: number;
  skipped: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

/** Estados de `Contract` sobre los que tiene sentido generar un cobro (sección 7, Bloque 7). */
const BILLABLE_CONTRACT_STATUSES: readonly ContractStatus[] = [
  ContractStatus.ACTIVE,
  ContractStatus.EXPIRING_SOON,
];

/** Estados de `Payment` desde los que el arrendatario puede iniciar un pago. */
const PAYABLE_STATUSES: readonly PaymentStatus[] = [PaymentStatus.PENDING, PaymentStatus.OVERDUE];

/**
 * `/api/payments` — cobros mensuales y su cobro vía ePayco (sección 7,
 * Bloque 7). Mismo patrón de ownership que `ContractsService`, aplicado
 * sobre la relación `Payment -> Contract -> Property`.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly timelineService: TimelineService,
    private readonly mailService: MailService,
    private readonly notificationsService: NotificationsService,
    private readonly storageService: StorageService,
    private readonly epaycoService: EpaycoService,
    private readonly receiptPdfService: ReceiptPdfService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  /**
   * POST /api/payments/generate — [LANDLORD, AGENCY_ADMIN, AGENT]. El
   * contrato debe tener ownership del requester y estar ACTIVE/EXPIRING_SOON
   * (sección 7). `amount` siempre es el `canon` vigente del contrato — no se
   * acepta como input para evitar que se genere un cobro con un monto
   * distinto al pactado. Un solo `Payment` por `contractId` + `period`
   * (409 si ya existe).
   */
  async generate(requester: AuthenticatedUser, dto: GeneratePaymentDto): Promise<Payment> {
    const contract = await this.findContractOrFail(dto.contractId);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException('No tienes permiso para generar cobros sobre este contrato');
    }

    this.assertBillable(contract);

    const payment = await this.createPaymentInTransaction(
      contract,
      dto.period,
      new Date(dto.dueDate),
    );

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: PAYMENT_TIMELINE_EVENT_TYPES.PAYMENT_GENERATED,
      title: 'Cobro generado',
      description: `Se generó el cobro del período ${dto.period} por ${formatCurrency(contract.canon)}`,
      metadata: { paymentId: payment.id, contractId: contract.id, period: dto.period },
    });

    await this.notifyPaymentGenerated(payment, contract);

    return payment;
  }

  /**
   * POST /api/payments/generate-bulk — [AGENCY_ADMIN]. Genera el cobro del
   * período dado para todos los contratos ACTIVE/EXPIRING_SOON de la
   * agencia del requester, saltando los que ya tienen un `Payment` de ese
   * período (409 → contado como `skipped`, no se propaga como error).
   *
   * Se procesa contrato por contrato de forma secuencial (no en paralelo):
   * cada uno abre su propia transacción serializable para calcular
   * `receiptNumber` (ver `createPaymentInTransaction`), y procesarlos en
   * paralelo multiplicaría los conflictos de serialización sin necesidad —
   * un lote de generación masiva no tiene requisitos de latencia estrictos.
   */
  async generateBulk(
    requester: AuthenticatedUser,
    dto: GenerateBulkPaymentDto,
  ): Promise<GenerateBulkResult> {
    if (!requester.agencyId) {
      throw new ForbiddenException('No perteneces a ninguna agencia');
    }

    const contracts = await this.prisma.contract.findMany({
      where: {
        status: { in: [...BILLABLE_CONTRACT_STATUSES] },
        property: { agencyId: requester.agencyId },
      },
      include: { property: true },
    });

    let created = 0;
    let skipped = 0;

    for (const contract of contracts) {
      try {
        const payment = await this.createPaymentInTransaction(
          contract,
          dto.period,
          new Date(dto.dueDate),
        );
        created += 1;

        await this.timelineService.record({
          propertyId: contract.propertyId,
          type: PAYMENT_TIMELINE_EVENT_TYPES.PAYMENT_GENERATED,
          title: 'Cobro generado (masivo)',
          description: `Se generó el cobro del período ${dto.period} por ${formatCurrency(contract.canon)}`,
          metadata: { paymentId: payment.id, contractId: contract.id, period: dto.period },
        });

        await this.notifyPaymentGenerated(payment, contract);
      } catch (error) {
        if (error instanceof ConflictException) {
          skipped += 1;
          continue;
        }
        throw error;
      }
    }

    return { created, skipped };
  }

  /**
   * GET /api/payments — listado por rol (sección 6). Antes de aplicar los
   * filtros de la query, se actualiza en bloque (`updateMany`) cualquier
   * `Payment` PENDING con `dueDate` vencida a OVERDUE, dentro del alcance
   * visible del requester. Es una actualización "perezosa" en lectura —
   * documentada explícitamente porque el cron que debería hacer esto de
   * forma proactiva llega en el Bloque 8 (notificaciones); mientras tanto,
   * cualquier GET refleja y persiste el estado correcto.
   */
  async findMany(
    requester: AuthenticatedUser,
    query: ListPaymentsQueryDto,
  ): Promise<PaginatedPayments> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const roleWhere = this.buildRoleWhere(requester);

    await this.markOverdueInScope(roleWhere);

    const where: Prisma.PaymentWhereInput = {
      ...roleWhere,
      ...(query.contractId ? { contractId: query.contractId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.period ? { period: query.period } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.payment.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  /** GET /api/payments/:id — detalle con ownership. Misma actualización perezosa de mora que `findMany`. */
  async findOne(requester: AuthenticatedUser, id: string): Promise<PaymentWithContract> {
    const payment = await this.findPaymentOrFail(id);

    if (!this.canView(requester, payment)) {
      throw new ForbiddenException('No tienes permiso para ver este pago');
    }

    return this.applyOverdueIfNeeded(payment);
  }

  /**
   * POST /api/payments/:id/pay — [TENANT dueño del pago]. Solo permitido
   * desde PENDING/OVERDUE (409 en cualquier otro estado — ya pagado o
   * cancelado). El `Payment` permanece en su estado actual hasta que llega
   * el webhook de confirmación (sección 9.1) — aquí solo se registra el
   * método elegido y la referencia de la transacción.
   */
  async pay(
    requester: AuthenticatedUser,
    id: string,
    dto: PayPaymentDto,
  ): Promise<{ checkoutUrl: string }> {
    const payment = await this.findPaymentOrFail(id);

    if (payment.tenantId !== requester.id) {
      throw new ForbiddenException('Solo el arrendatario dueño del pago puede iniciarlo');
    }

    const current = await this.applyOverdueIfNeeded(payment);

    if (!PAYABLE_STATUSES.includes(current.status)) {
      throw new ConflictException('Este pago no está disponible para pagarse en su estado actual');
    }

    const { checkoutUrl, reference } = await this.epaycoService.createCheckout({
      paymentId: payment.id,
      amount: payment.amount,
      period: payment.period,
      method: dto.method,
      propertyName: payment.contract.property.name,
    });

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { method: dto.method, epaycoTransactionId: reference },
    });

    return { checkoutUrl };
  }

  /**
   * POST /api/payments/epayco/webhook — [público]. Regla absoluta #7: la
   * firma se valida SIEMPRE, antes de tocar cualquier dato. Idempotente: si
   * el `Payment` ya está PAID, responde sin duplicar recibo/email/timeline.
   */
  async handleWebhook(
    rawBody: Record<string, unknown>,
  ): Promise<{ paymentId: string; status: PaymentStatus }> {
    const payload = this.epaycoService.parseWebhookPayload(rawBody);

    if (!this.epaycoService.validateSignature(payload)) {
      throw new ForbiddenException('La firma del webhook de ePayco no es válida');
    }

    const payment = await this.findPaymentOrFail(payload.x_id_invoice);

    if (payment.status === PaymentStatus.PAID) {
      return { paymentId: payment.id, status: payment.status };
    }

    // Fix de seguridad (defensa en profundidad): la firma HMAC ya cubre
    // `x_amount` (ver `EpaycoService.validateSignature`), así que un monto
    // alterado sin recalcular la firma ya sería rechazado antes de llegar
    // aquí. Aun así, se compara explícitamente contra `payment.amount` como
    // barrera adicional barata — si algún día la fórmula de firma cambiara
    // o hubiera un bug en su validación, esto evita marcar como pagado un
    // monto distinto al pactado.
    this.assertWebhookAmountMatches(payment, payload.x_amount);

    const accepted = payload.x_response.trim().toLowerCase() === 'aceptada';

    const updated = accepted
      ? await this.confirmPayment(payment, payload.x_transaction_id)
      : await this.rejectPayment(payment);

    return { paymentId: updated.id, status: updated.status };
  }

  /** GET /api/payments/:id/receipt — URL firmada del recibo (mismo patrón que `ContractsService.getPdfUrl`). */
  async getReceiptUrl(requester: AuthenticatedUser, id: string): Promise<{ url: string }> {
    const payment = await this.findPaymentOrFail(id);

    if (!this.canView(requester, payment)) {
      throw new ForbiddenException('No tienes permiso para descargar el recibo de este pago');
    }

    if (!payment.receiptUrl) {
      throw new NotFoundException('El recibo de este pago aún no ha sido generado');
    }

    const url = await this.storageService.getSignedUrl(payment.receiptUrl);
    return { url };
  }

  /**
   * Fix de seguridad (defensa en profundidad del webhook de ePayco): compara
   * `x_amount` contra `payment.amount` antes de confirmar el pago. Si
   * difieren, no se marca PAID — se registra el detalle en el log interno y
   * se lanza `ConflictException` (409) para que el llamador (ePayco) vea un
   * error sin filtrar el monto esperado en el mensaje de respuesta.
   */
  private assertWebhookAmountMatches(payment: Payment, reportedAmount: string): void {
    const reported = Number(reportedAmount);

    if (!Number.isFinite(reported) || Math.round(reported) !== payment.amount) {
      this.logger.error(
        `Monto del webhook de ePayco no coincide con el pago ${payment.id}: ` +
          `esperado=${payment.amount}, reportado="${reportedAmount}"`,
      );
      throw new ConflictException('El monto reportado por la pasarela no coincide con el del pago');
    }
  }

  // ─── Confirmación / rechazo (privado) ─────────────────────────────────

  /**
   * Pago aceptado: PAID + `paidAt`, genera el recibo en PDF numerado, lo
   * sube a `receipts/[paymentId]/`, envía `payment-confirmed` a ambas
   * partes con el PDF adjunto y registra el `TimelineEvent`.
   *
   * A diferencia de `ContractsService.sendContractSignedEmails` (que
   * vuelve a descargar el PDF ya subido para adjuntarlo), aquí se reutiliza
   * directamente el buffer recién generado — no hay necesidad de
   * "redescargar lo mismo que se acaba de generar" dentro de la misma
   * operación.
   */
  private async confirmPayment(
    payment: PaymentWithContract,
    transactionId: string,
  ): Promise<Payment> {
    const { landlord, tenant } = await this.getParties(payment.contract);
    const paidAt = new Date();

    const receiptBuffer = await this.receiptPdfService.generate({
      payment: { ...payment, paidAt, epaycoTransactionId: transactionId },
      contract: payment.contract,
      property: payment.contract.property,
      landlord,
      tenant,
    });

    const storagePath = `receipts/${payment.id}/${randomUUID()}.pdf`;
    await this.storageService.upload(storagePath, receiptBuffer, 'application/pdf');

    const updated = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.PAID,
        paidAt,
        epaycoTransactionId: transactionId,
        receiptUrl: storagePath,
      },
    });

    await this.timelineService.record({
      propertyId: payment.contract.propertyId,
      type: PAYMENT_TIMELINE_EVENT_TYPES.PAYMENT_CONFIRMED,
      title: 'Pago confirmado',
      description: `Se confirmó el pago del período ${payment.period} por ${formatCurrency(payment.amount)}`,
      metadata: { paymentId: payment.id, contractId: payment.contractId },
    });

    const frontendUrl = this.configService.get('frontendUrl', { infer: true });

    for (const [recipient, paymentUrl] of [
      [tenant, `${frontendUrl}/tenant/payments`],
      [landlord, `${frontendUrl}/landlord/payments`],
    ] as const) {
      const { subject, html } = paymentConfirmedTemplate({
        recipientName: recipient.name,
        propertyName: payment.contract.property.name,
        period: payment.period,
        amount: payment.amount,
        receiptNumber: payment.receiptNumber,
      });

      const emailSent = await this.mailService.send({
        to: recipient.email,
        subject,
        html,
        attachments: [{ filename: `recibo-${payment.receiptNumber}.pdf`, content: receiptBuffer }],
      });

      // Bloque 8: el email ya se envió arriba con su plantilla específica
      // (`payment-confirmed`) — se registra ese resultado y se dispara solo
      // el canal PUSH vía `notify()` (ver `NotificationsService`).
      const notificationParams = {
        type: NOTIFICATION_TYPES.PAYMENT_CONFIRMED,
        title: subject,
        body: `Se confirmó el pago de ${formatPeriod(payment.period)} por ${formatCurrency(payment.amount)}.`,
        relatedEntity: NOTIFICATION_RELATED_ENTITIES.PAYMENT,
        relatedId: payment.id,
      };
      await this.notificationsService.recordEmailResult(
        recipient.id,
        notificationParams,
        emailSent,
      );
      await this.notificationsService.notify(
        recipient.id,
        { ...notificationParams, url: paymentUrl },
        [NotificationChannel.PUSH],
      );
    }

    return updated;
  }

  /**
   * Cobro generado (sección 10, Bloque 8) — a diferencia de las
   * confirmaciones/firmas anteriores, este flujo no tiene una plantilla de
   * email específica en la sección 9.4, así que `notify()` se llama con
   * ambos canales por defecto (usa la plantilla genérica de notificación).
   */
  private async notifyPaymentGenerated(
    payment: Payment,
    contract: ContractWithProperty,
  ): Promise<void> {
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });

    await this.notificationsService.notify(contract.tenantId, {
      type: NOTIFICATION_TYPES.PAYMENT_GENERATED,
      title: `Nuevo cobro de ${contract.property.name}`,
      body: `Se generó el cobro de ${formatPeriod(payment.period)} por ${formatCurrency(payment.amount)}.`,
      relatedEntity: NOTIFICATION_RELATED_ENTITIES.PAYMENT,
      relatedId: payment.id,
      url: `${frontendUrl}/tenant/payments/${payment.id}/pay`,
    });
  }

  /** Pago rechazado/fallido: vuelve a PENDING (limpia el método) y registra el `TimelineEvent`. */
  private async rejectPayment(payment: PaymentWithContract): Promise<Payment> {
    const updated = await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.PENDING, method: null },
    });

    await this.timelineService.record({
      propertyId: payment.contract.propertyId,
      type: PAYMENT_TIMELINE_EVENT_TYPES.PAYMENT_REJECTED,
      title: 'Pago rechazado',
      description: `El intento de pago del período ${payment.period} fue rechazado por la pasarela`,
      metadata: { paymentId: payment.id, contractId: payment.contractId },
    });

    return updated;
  }

  // ─── Generación con receiptNumber consecutivo (privado) ───────────────

  /**
   * Crea el `Payment` con `receiptNumber` = MAX(receiptNumber) actual + 1.
   *
   * Decisión documentada (regla absoluta #1 — no inventar campos ni
   * secuencias fuera del schema): `Payment.receiptNumber` es un `Int`
   * requerido sin relación a una secuencia de Postgres propia ni a un
   * contador en otra tabla. Se calcula dentro de una transacción con
   * aislamiento SERIALIZABLE (verificación de duplicado + MAX + create),
   * lo que garantiza consecutivos sin huecos frente a escrituras
   * concurrentes: si Postgres detecta un conflicto de serialización,
   * Prisma lanza `P2034`, que aquí se traduce en un 409 para que el
   * cliente reintente en lugar de dejar escapar el error interno.
   *
   * La misma transacción también aplica la regla de "un solo Payment por
   * contrato + período" (409 si ya existe).
   */
  private async createPaymentInTransaction(
    contract: Pick<Contract, 'id' | 'tenantId' | 'canon'>,
    period: string,
    dueDate: Date,
  ): Promise<Payment> {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const existing = await tx.payment.findFirst({
            where: { contractId: contract.id, period },
            select: { id: true },
          });

          if (existing) {
            throw new ConflictException(
              `Ya existe un cobro generado para el período ${period} de este contrato`,
            );
          }

          const { _max } = await tx.payment.aggregate({ _max: { receiptNumber: true } });
          const receiptNumber = (_max.receiptNumber ?? 0) + 1;

          return tx.payment.create({
            data: {
              contractId: contract.id,
              tenantId: contract.tenantId,
              amount: contract.canon,
              period,
              dueDate,
              receiptNumber,
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException(
          'No se pudo generar el cobro por una condición de carrera. Intenta de nuevo',
        );
      }
      throw error;
    }
  }

  // ─── Mora (lazy update en lectura) ─────────────────────────────────────

  private async markOverdueInScope(scopeWhere: Prisma.PaymentWhereInput): Promise<void> {
    await this.prisma.payment.updateMany({
      where: { ...scopeWhere, status: PaymentStatus.PENDING, dueDate: { lt: new Date() } },
      data: { status: PaymentStatus.OVERDUE },
    });
  }

  private async applyOverdueIfNeeded<T extends Payment>(payment: T): Promise<T> {
    if (payment.status === PaymentStatus.PENDING && payment.dueDate.getTime() < Date.now()) {
      const updated = await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.OVERDUE },
      });
      return { ...payment, ...updated };
    }
    return payment;
  }

  // ─── Ownership (sección 6, mismo criterio que ContractsService) ──────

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

  private canView(requester: AuthenticatedUser, payment: PaymentWithContract): boolean {
    if (requester.id === payment.tenantId || requester.id === payment.contract.landlordId) {
      return true;
    }

    if (requester.role === UserRole.AGENCY_ADMIN) {
      return (
        requester.agencyId !== null && requester.agencyId === payment.contract.property.agencyId
      );
    }

    if (requester.role === UserRole.AGENT) {
      return (
        requester.agencyId !== null &&
        requester.agencyId === payment.contract.property.agencyId &&
        payment.contract.landlordId === requester.id
      );
    }

    return false;
  }

  private buildRoleWhere(requester: AuthenticatedUser): Prisma.PaymentWhereInput {
    switch (requester.role) {
      case UserRole.LANDLORD:
        return { contract: { landlordId: requester.id } };

      case UserRole.TENANT:
        return { tenantId: requester.id };

      case UserRole.AGENCY_ADMIN:
        if (!requester.agencyId) {
          throw new ForbiddenException('No perteneces a ninguna agencia');
        }
        return { contract: { property: { agencyId: requester.agencyId } } };

      case UserRole.AGENT:
        if (!requester.agencyId) {
          throw new ForbiddenException('No perteneces a ninguna agencia');
        }
        return {
          contract: { landlordId: requester.id, property: { agencyId: requester.agencyId } },
        };

      default:
        return { id: '__unreachable__' };
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────

  private assertBillable(contract: Contract): void {
    if (!BILLABLE_CONTRACT_STATUSES.includes(contract.status)) {
      throw new ConflictException(
        'Solo puedes generar cobros sobre un contrato activo o próximo a vencer',
      );
    }
  }

  private async findContractOrFail(contractId: string): Promise<ContractWithProperty> {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      include: { property: true },
    });

    if (!contract) {
      throw new NotFoundException('El contrato no existe');
    }

    return contract;
  }

  private async findPaymentOrFail(id: string): Promise<PaymentWithContract> {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: { contract: { include: { property: true } } },
    });

    if (!payment) {
      throw new NotFoundException('El pago no existe');
    }

    return payment;
  }

  private async getParties(contract: { tenantId: string; landlordId: string }): Promise<{
    landlord: User;
    tenant: User;
  }> {
    const [landlord, tenant] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: contract.landlordId } }),
      this.prisma.user.findUniqueOrThrow({ where: { id: contract.tenantId } }),
    ]);
    return { landlord, tenant };
  }
}
