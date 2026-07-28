import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  Contract,
  ContractStatus,
  NotificationChannel,
  PaymentStatus,
  Property,
  PropertyStatus,
  User,
} from '@prisma/client';
import { formatCurrency, formatPeriod } from '@llave/shared';
import { addUtcDays, startOfUtcDay, startOfUtcMonth } from '../common/utils/date.util';
import { CONTRACT_TIMELINE_EVENT_TYPES } from '../common/constants/contract-timeline.constants';
import {
  NOTIFICATION_RELATED_ENTITIES,
  NOTIFICATION_TYPES,
} from '../common/constants/notification.constants';
import { AppConfig } from '../config/configuration';
import { CurrentIpc, IpcService } from '../ipc/ipc.service';
import { MailService } from './mail/mail.service';
import { ipcNotificationTemplate } from './mail/templates/ipc-notification.template';
import { paymentOverdueTemplate } from './mail/templates/payment-overdue.template';
import { paymentReminderTemplate } from './mail/templates/payment-reminder.template';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { TimelineService } from '../timeline/timeline.service';

/** Días antes del `dueDate` en los que se envía el recordatorio de pago (sección 10, Bloque 8). */
const REMINDER_DAYS_BEFORE_DUE = 10;
/** Día exacto de mora en el que se avisa a ambas partes (sección 10, Bloque 8). */
const OVERDUE_ALERT_DAY = 3;
/** Días antes del `endDate` del contrato en los que se avisa el vencimiento próximo. */
const CONTRACT_EXPIRING_SOON_DAYS = 30;

export interface MarkOverdueResult {
  updated: number;
}

/**
 * Cron scheduler del Bloque 8 (sección 10 del documento maestro). Corre:
 *  - Diario 08:00 America/Bogota (`runDailyAlerts`): las 5 alertas descritas
 *    en la sección 10 (recordatorio de pago, vencimiento hoy, mora a los 3
 *    días, recordatorio diario en mora, vencimiento de contrato).
 *  - Cada hora (`markOverduePayments`): complementa el "lazy update" que ya
 *    hace `PaymentsService` en cada lectura (Bloque 7) — así un `Payment`
 *    vencido queda en `OVERDUE` aunque nadie lo consulte por la API.
 *
 * Idempotencia diaria: antes de notificar, cada alerta consulta
 * `NotificationsService.existsToday(userId, type, relatedId)` para no
 * duplicar la misma notificación el mismo día si el cron se ejecuta más de
 * una vez (ver `NotificationsController` para el disparo manual de
 * verificación).
 */
@Injectable()
export class NotificationsCronService {
  private readonly logger = new Logger(NotificationsCronService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly timelineService: TimelineService,
    private readonly mailService: MailService,
    private readonly ipcService: IpcService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  @Cron('0 8 * * *', { timeZone: 'America/Bogota', name: 'llave-daily-alerts' })
  async runDailyAlerts(): Promise<void> {
    this.logger.log('Ejecutando alertas diarias (Bloque 8)...');
    await this.sendPaymentReminders();
    await this.sendDueTodayAlerts();
    await this.sendOverdueMoraAlerts();
    await this.sendDailyOverdueReminders();
    await this.processExpiringSoonContracts();
    await this.processExpiredContracts();
    this.logger.log('Alertas diarias completadas.');
  }

  @Cron(CronExpression.EVERY_HOUR, { name: 'llave-mark-overdue-payments' })
  async markOverduePayments(): Promise<MarkOverdueResult> {
    const result = await this.prisma.payment.updateMany({
      where: { status: PaymentStatus.PENDING, dueDate: { lt: new Date() } },
      data: { status: PaymentStatus.OVERDUE },
    });
    if (result.count > 0) {
      this.logger.log(`${result.count} pago(s) marcado(s) como OVERDUE.`);
    }
    return { updated: result.count };
  }

  /**
   * Cron mensual del Bloque 11 (sección 10, Bloque 11 punto 1). Corre el
   * primer día de cada mes a las 09:00 America/Bogota — se elige este
   * servicio (en vez de un `IpcCronService` separado) porque ya centraliza
   * todos los cron de alertas y comparte `notifyOnce`/`sendTemplatedAlert`
   * con el resto del módulo (decisión documentada, ver también
   * `IpcModule`/`IpcService`).
   *
   * Revisa contratos ACTIVE/EXPIRING_SOON con `endDate` a
   * `CONTRACT_EXPIRING_SOON_DAYS` (30) días o menos, calcula el nuevo canon
   * estimado con `IpcService.getCurrentIpc()` y notifica al arrendador
   * (email `ipc-notification` + push) con idempotencia MENSUAL: usa
   * `NotificationsService.existsSince(..., startOfUtcMonth())` en vez de
   * `existsToday` para no volver a notificar el mismo contrato el mismo mes
   * si el cron corre más de una vez (sin agregar ningún campo nuevo al
   * schema, regla absoluta #1).
   */
  @Cron('0 9 1 * *', { timeZone: 'America/Bogota', name: 'llave-monthly-ipc-alerts' })
  async runMonthlyIpcAlerts(): Promise<void> {
    this.logger.log('Ejecutando alertas mensuales de IPC (Bloque 11)...');

    const threshold = addUtcDays(startOfUtcDay(), CONTRACT_EXPIRING_SOON_DAYS + 1);
    const contracts = await this.prisma.contract.findMany({
      where: {
        status: { in: [ContractStatus.ACTIVE, ContractStatus.EXPIRING_SOON] },
        endDate: { gte: new Date(), lt: threshold },
      },
      include: { property: true },
    });

    const currentIpc = await this.ipcService.getCurrentIpc();

    for (const contract of contracts) {
      await this.notifyIpcEstimateOnce(contract, contract.property, currentIpc);
    }

    this.logger.log('Alertas mensuales de IPC completadas.');
  }

  // ─── (a) Recordatorio 10 días antes del vencimiento (tenant) ──────────

  private async sendPaymentReminders(): Promise<void> {
    const windowStart = startOfUtcDay(addUtcDays(new Date(), REMINDER_DAYS_BEFORE_DUE));
    const windowEnd = addUtcDays(windowStart, 1);

    const payments = await this.prisma.payment.findMany({
      where: { status: PaymentStatus.PENDING, dueDate: { gte: windowStart, lt: windowEnd } },
      include: { contract: { include: { property: true } } },
    });

    for (const payment of payments) {
      await this.notifyOnce(
        payment.tenantId,
        NOTIFICATION_TYPES.PAYMENT_REMINDER,
        payment.id,
        async () => {
          const tenant = await this.prisma.user.findUniqueOrThrow({
            where: { id: payment.tenantId },
          });
          const frontendUrl = this.configService.get('frontendUrl', { infer: true });
          const payUrl = `${frontendUrl}/tenant/payments/${payment.id}/pay`;

          const { subject, html } = paymentReminderTemplate({
            recipientName: tenant.name,
            propertyName: payment.contract.property.name,
            period: payment.period,
            amount: payment.amount,
            dueDate: payment.dueDate,
            payUrl,
          });

          await this.sendTemplatedAlert(tenant, {
            type: NOTIFICATION_TYPES.PAYMENT_REMINDER,
            subject,
            html,
            body: `Tu pago de ${formatPeriod(payment.period)} por ${formatCurrency(payment.amount)} vence en ${REMINDER_DAYS_BEFORE_DUE} días.`,
            relatedEntity: NOTIFICATION_RELATED_ENTITIES.PAYMENT,
            relatedId: payment.id,
            url: payUrl,
          });
        },
      );
    }
  }

  // ─── (b) Alerta el día del vencimiento (tenant) ────────────────────────

  private async sendDueTodayAlerts(): Promise<void> {
    const windowStart = startOfUtcDay();
    const windowEnd = addUtcDays(windowStart, 1);

    const payments = await this.prisma.payment.findMany({
      where: { status: PaymentStatus.PENDING, dueDate: { gte: windowStart, lt: windowEnd } },
      include: { contract: { include: { property: true } } },
    });

    for (const payment of payments) {
      await this.notifyOnce(
        payment.tenantId,
        NOTIFICATION_TYPES.PAYMENT_DUE_TODAY,
        payment.id,
        async () => {
          const frontendUrl = this.configService.get('frontendUrl', { infer: true });
          await this.notificationsService.notify(payment.tenantId, {
            type: NOTIFICATION_TYPES.PAYMENT_DUE_TODAY,
            title: `Tu arriendo de ${payment.contract.property.name} vence hoy`,
            body: `El pago de ${formatPeriod(payment.period)} por ${formatCurrency(payment.amount)} vence hoy.`,
            relatedEntity: NOTIFICATION_RELATED_ENTITIES.PAYMENT,
            relatedId: payment.id,
            url: `${frontendUrl}/tenant/payments/${payment.id}/pay`,
          });
        },
      );
    }
  }

  // ─── (c) Alerta de mora a los 3 días (tenant y landlord) ───────────────

  private async sendOverdueMoraAlerts(): Promise<void> {
    const windowStart = startOfUtcDay(addUtcDays(new Date(), -OVERDUE_ALERT_DAY));
    const windowEnd = addUtcDays(windowStart, 1);

    const payments = await this.prisma.payment.findMany({
      where: { status: PaymentStatus.OVERDUE, dueDate: { gte: windowStart, lt: windowEnd } },
      include: { contract: { include: { property: true } } },
    });

    for (const payment of payments) {
      const { landlord, tenant } = await this.getParties(payment.contract);
      const frontendUrl = this.configService.get('frontendUrl', { infer: true });

      for (const [recipient, isTenant, ctaUrl] of [
        [tenant, true, `${frontendUrl}/tenant/payments/${payment.id}/pay`],
        [landlord, false, `${frontendUrl}/landlord/payments`],
      ] as const) {
        await this.notifyOnce(
          recipient.id,
          NOTIFICATION_TYPES.PAYMENT_OVERDUE,
          payment.id,
          async () => {
            const { subject, html } = paymentOverdueTemplate({
              recipientName: recipient.name,
              propertyName: payment.contract.property.name,
              period: payment.period,
              amount: payment.amount,
              daysOverdue: OVERDUE_ALERT_DAY,
              ctaUrl,
              isTenant,
            });

            await this.sendTemplatedAlert(recipient, {
              type: NOTIFICATION_TYPES.PAYMENT_OVERDUE,
              subject,
              html,
              body: `El pago de ${formatPeriod(payment.period)} por ${formatCurrency(payment.amount)} lleva ${OVERDUE_ALERT_DAY} días en mora.`,
              relatedEntity: NOTIFICATION_RELATED_ENTITIES.PAYMENT,
              relatedId: payment.id,
              url: ctaUrl,
            });
          },
        );
      }
    }
  }

  // ─── (d) Recordatorio diario mientras esté en mora (tenant) ────────────

  private async sendDailyOverdueReminders(): Promise<void> {
    const payments = await this.prisma.payment.findMany({
      where: { status: PaymentStatus.OVERDUE },
      include: { contract: { include: { property: true } } },
    });

    for (const payment of payments) {
      await this.notifyOnce(
        payment.tenantId,
        NOTIFICATION_TYPES.PAYMENT_OVERDUE_DAILY,
        payment.id,
        async () => {
          const tenant = await this.prisma.user.findUniqueOrThrow({
            where: { id: payment.tenantId },
          });
          const frontendUrl = this.configService.get('frontendUrl', { infer: true });
          const payUrl = `${frontendUrl}/tenant/payments/${payment.id}/pay`;
          const daysOverdue = Math.max(
            1,
            Math.round(
              (startOfUtcDay().getTime() - startOfUtcDay(payment.dueDate).getTime()) /
                (24 * 60 * 60 * 1000),
            ),
          );

          const { subject, html } = paymentOverdueTemplate({
            recipientName: tenant.name,
            propertyName: payment.contract.property.name,
            period: payment.period,
            amount: payment.amount,
            daysOverdue,
            ctaUrl: payUrl,
            isTenant: true,
          });

          await this.sendTemplatedAlert(tenant, {
            type: NOTIFICATION_TYPES.PAYMENT_OVERDUE_DAILY,
            subject,
            html,
            body: `El pago de ${formatPeriod(payment.period)} por ${formatCurrency(payment.amount)} sigue en mora (${daysOverdue} días).`,
            relatedEntity: NOTIFICATION_RELATED_ENTITIES.PAYMENT,
            relatedId: payment.id,
            url: payUrl,
          });
        },
      );
    }
  }

  // ─── (e) Vencimiento de contrato: ACTIVE → EXPIRING_SOON → EXPIRED ─────

  private async processExpiringSoonContracts(): Promise<void> {
    const threshold = addUtcDays(startOfUtcDay(), CONTRACT_EXPIRING_SOON_DAYS + 1);

    const contracts = await this.prisma.contract.findMany({
      where: { status: ContractStatus.ACTIVE, endDate: { gte: new Date(), lt: threshold } },
      include: { property: true },
    });

    for (const contract of contracts) {
      await this.prisma.contract.update({
        where: { id: contract.id },
        data: { status: ContractStatus.EXPIRING_SOON },
      });

      await this.timelineService.record({
        propertyId: contract.propertyId,
        type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_EXPIRING_SOON,
        title: 'Contrato próximo a vencer',
        description: `El contrato vence el ${contract.endDate.toISOString().slice(0, 10)}`,
        metadata: { contractId: contract.id },
      });

      const { landlord, tenant } = await this.getParties(contract);
      const frontendUrl = this.configService.get('frontendUrl', { infer: true });

      for (const [recipient, url] of [
        [landlord, `${frontendUrl}/landlord/contracts/${contract.id}`],
        [tenant, `${frontendUrl}/tenant/contract`],
      ] as const) {
        await this.notificationsService.notify(recipient.id, {
          type: NOTIFICATION_TYPES.CONTRACT_EXPIRING_SOON,
          title: `El contrato de ${contract.property.name} está próximo a vencer`,
          body: `El contrato de arrendamiento de ${contract.property.name} vence el ${contract.endDate.toISOString().slice(0, 10)}.`,
          relatedEntity: NOTIFICATION_RELATED_ENTITIES.CONTRACT,
          relatedId: contract.id,
          url,
        });
      }
    }
  }

  private async processExpiredContracts(): Promise<void> {
    const contracts = await this.prisma.contract.findMany({
      where: {
        status: { in: [ContractStatus.ACTIVE, ContractStatus.EXPIRING_SOON] },
        endDate: { lt: new Date() },
      },
      include: { property: true },
    });

    for (const contract of contracts) {
      await this.prisma.$transaction([
        this.prisma.contract.update({
          where: { id: contract.id },
          data: { status: ContractStatus.EXPIRED },
        }),
        this.prisma.property.update({
          where: { id: contract.propertyId },
          data: { status: PropertyStatus.AVAILABLE },
        }),
      ]);

      await this.timelineService.record({
        propertyId: contract.propertyId,
        type: CONTRACT_TIMELINE_EVENT_TYPES.CONTRACT_EXPIRED,
        title: 'Contrato expirado',
        description: 'El contrato venció sin renovación y el inmueble quedó disponible',
        metadata: { contractId: contract.id },
      });

      const { landlord, tenant } = await this.getParties(contract);
      const frontendUrl = this.configService.get('frontendUrl', { infer: true });

      for (const [recipient, url] of [
        [landlord, `${frontendUrl}/landlord/contracts/${contract.id}`],
        [tenant, `${frontendUrl}/tenant/contract`],
      ] as const) {
        await this.notificationsService.notify(recipient.id, {
          type: NOTIFICATION_TYPES.CONTRACT_EXPIRED,
          title: `El contrato de ${contract.property.name} expiró`,
          body: `El contrato de arrendamiento de ${contract.property.name} venció el ${contract.endDate.toISOString().slice(0, 10)} y el inmueble quedó disponible.`,
          relatedEntity: NOTIFICATION_RELATED_ENTITIES.CONTRACT,
          relatedId: contract.id,
          url,
        });
      }
    }
  }

  // ─── (f) IPC mensual: estimado de reajuste al arrendador (Bloque 11) ───

  /**
   * Notifica al arrendador el estimado de reajuste de IPC de `contract`, con
   * idempotencia mensual (`existsSince(..., startOfUtcMonth())`). Envía el
   * email `ipc-notification` con la plantilla específica (mismo patrón que
   * `sendTemplatedAlert`) y registra un `TimelineEvent`
   * `IPC_RENEWAL_UPCOMING` sobre el inmueble (regla absoluta #11).
   */
  private async notifyIpcEstimateOnce(
    contract: Contract,
    property: Property,
    currentIpc: CurrentIpc,
  ): Promise<void> {
    const monthStart = startOfUtcMonth();
    const alreadyNotified = await this.notificationsService.existsSince(
      contract.landlordId,
      NOTIFICATION_TYPES.IPC_RENEWAL_ESTIMATE,
      contract.id,
      monthStart,
    );
    if (alreadyNotified) {
      return;
    }

    const landlord = await this.prisma.user.findUniqueOrThrow({
      where: { id: contract.landlordId },
    });
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const renewUrl = `${frontendUrl}/landlord/contracts/${contract.id}`;

    const { percentage } = currentIpc;
    const estimatedNewCanon =
      percentage !== null ? Math.round(contract.canon * (1 + percentage / 100)) : null;

    const { subject, html } = ipcNotificationTemplate({
      landlordName: landlord.name,
      propertyName: property.name,
      currentCanon: contract.canon,
      percentage,
      estimatedNewCanon,
      renewUrl,
    });

    const body =
      percentage !== null && estimatedNewCanon !== null
        ? `El contrato de ${property.name} vence pronto. Con el IPC de ${percentage.toFixed(2)}%, el canon estimado pasaría de ${formatCurrency(contract.canon)} a ${formatCurrency(estimatedNewCanon)}.`
        : `El contrato de ${property.name} vence pronto y no hay un IPC configurado. Configúralo o define el nuevo canon manualmente antes de renovar.`;

    const emailSent = await this.mailService.send({ to: landlord.email, subject, html });

    await this.notificationsService.recordEmailResult(
      contract.landlordId,
      {
        type: NOTIFICATION_TYPES.IPC_RENEWAL_ESTIMATE,
        title: subject,
        body,
        relatedEntity: NOTIFICATION_RELATED_ENTITIES.CONTRACT,
        relatedId: contract.id,
      },
      emailSent,
    );

    await this.notificationsService.notify(
      contract.landlordId,
      {
        type: NOTIFICATION_TYPES.IPC_RENEWAL_ESTIMATE,
        title: subject,
        body,
        relatedEntity: NOTIFICATION_RELATED_ENTITIES.CONTRACT,
        relatedId: contract.id,
        url: renewUrl,
      },
      [NotificationChannel.PUSH],
    );

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: CONTRACT_TIMELINE_EVENT_TYPES.IPC_RENEWAL_UPCOMING,
      title: 'Renovación próxima: IPC estimado',
      description:
        percentage !== null
          ? `Renovación próxima: IPC estimado ${percentage.toFixed(2)}%`
          : 'Renovación próxima: IPC no configurado',
      metadata: { contractId: contract.id, percentage, estimatedNewCanon },
    });
  }

  // ─── Helpers ────────────────────────────────────────────────────────────

  /**
   * Envuelve una alerta con idempotencia diaria
   * (`NotificationsService.existsToday`) — evita volver a notificar el
   * mismo `type` + `relatedId` a un usuario el mismo día si el cron corre
   * más de una vez.
   */
  private async notifyOnce(
    userId: string,
    type: string,
    relatedId: string,
    action: () => Promise<void>,
  ): Promise<void> {
    if (await this.notificationsService.existsToday(userId, type, relatedId)) {
      return;
    }
    await action();
  }

  /**
   * Envía un email con una plantilla específica del cron (payment-reminder,
   * payment-overdue) y refleja el resultado en `Notification` sin duplicar
   * el envío: EMAIL vía `recordEmailResult` (ya se envió arriba) + PUSH vía
   * `notify()` restringido a ese canal — mismo patrón documentado en
   * `NotificationsService`.
   */
  private async sendTemplatedAlert(
    recipient: User,
    params: {
      type: string;
      subject: string;
      html: string;
      body: string;
      relatedEntity: string;
      relatedId: string;
      url: string;
    },
  ): Promise<void> {
    const sent = await this.mailService.send({
      to: recipient.email,
      subject: params.subject,
      html: params.html,
    });

    await this.notificationsService.recordEmailResult(
      recipient.id,
      {
        type: params.type,
        title: params.subject,
        body: params.body,
        relatedEntity: params.relatedEntity,
        relatedId: params.relatedId,
      },
      sent,
    );

    await this.notificationsService.notify(
      recipient.id,
      {
        type: params.type,
        title: params.subject,
        body: params.body,
        relatedEntity: params.relatedEntity,
        relatedId: params.relatedId,
        url: params.url,
      },
      [NotificationChannel.PUSH],
    );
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
