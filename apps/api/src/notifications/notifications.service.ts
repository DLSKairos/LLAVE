import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Notification,
  NotificationChannel,
  NotificationStatus,
  Prisma,
  PushSubscription,
  User,
} from '@prisma/client';
import { startOfUtcDay } from '../common/utils/date.util';
import { AppConfig } from '../config/configuration';
import { PrismaService } from '../prisma/prisma.service';
import { ListNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { SubscribePushDto } from './dto/subscribe-push.dto';
import { UnsubscribePushDto } from './dto/unsubscribe-push.dto';
import { MailService } from './mail/mail.service';
import { notificationGenericTemplate } from './mail/templates/notification-generic.template';
import { WebPushService } from './push/web-push.service';

/** Parámetros de `NotificationsService.notify()` (Bloque 8). */
export interface NotifyParams {
  /** Tipo de notificación, ver `NOTIFICATION_TYPES`. */
  type: string;
  title: string;
  body: string;
  relatedEntity?: string;
  relatedId?: string;
  /** URL de destino: se embebe en el payload push y como CTA del email genérico. */
  url?: string;
}

export interface PaginatedNotifications {
  items: Notification[];
  total: number;
  page: number;
  limit: number;
  unreadCount: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

/** Canales despachados por `notify()` cuando el llamador no restringe explícitamente. */
const ALL_CHANNELS: readonly NotificationChannel[] = [
  NotificationChannel.PUSH,
  NotificationChannel.EMAIL,
];

/**
 * `/api/notifications` — módulo de notificaciones (Bloque 8, sección 7).
 *
 * `notify()` es el punto central: crea un registro `Notification` por cada
 * canal en `channels` y lo despacha (push vía `WebPushService`, email vía
 * `MailService` con la plantilla genérica `notification-generic`).
 *
 * Decisión de arquitectura (evitar emails duplicados en flujos que ya tienen
 * su propia plantilla rica — contract-sent, contract-signed,
 * payment-confirmed, contract-terminated): esos flujos NO delegan el envío
 * del email a `notify()`. En su lugar:
 *   1. Envían su email con la plantilla específica como ya lo hacían.
 *   2. Llaman a `notify(userId, params, [NotificationChannel.PUSH])` para la
 *      notificación push.
 *   3. Llaman a `recordEmailAlreadySent(userId, params)` para que ese envío
 *      quede reflejado en el centro de notificaciones (`GET /notifications`)
 *      como un registro EMAIL ya `SENT`, sin volver a enviarlo.
 * Los flujos SIN plantilla específica (cobro generado, alertas del cron)
 * usan `notify()` con ambos canales — ahí sí genera el email con la
 * plantilla genérica.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly webPushService: WebPushService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  /** Ver documentación de la clase. Nunca lanza — un fallo de notificación no debe romper el flujo que la origina. */
  async notify(
    userId: string,
    params: NotifyParams,
    channels: readonly NotificationChannel[] = ALL_CHANNELS,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      this.logger.warn(
        `notify(): el usuario ${userId} no existe, se omite la notificación "${params.type}"`,
      );
      return;
    }

    if (channels.includes(NotificationChannel.PUSH)) {
      await this.dispatchPush(user, params);
    }

    if (channels.includes(NotificationChannel.EMAIL)) {
      await this.dispatchEmail(user, params);
    }
  }

  /**
   * Registra en `Notification` (canal EMAIL) el resultado de un email que el
   * llamador ya envió con su propia plantilla específica (contract-sent,
   * contract-signed, payment-confirmed, contract-terminated,
   * payment-reminder, payment-overdue...) — ver el documento de la clase.
   * No envía nada por sí mismo, solo dispersa el registro para que el
   * centro de notificaciones lo refleje sin duplicar el envío real.
   */
  async recordEmailResult(
    userId: string,
    params: Omit<NotifyParams, 'url'>,
    success: boolean,
  ): Promise<void> {
    await this.prisma.notification.create({
      data: {
        userId,
        type: params.type,
        channel: NotificationChannel.EMAIL,
        title: params.title,
        body: params.body,
        relatedEntity: params.relatedEntity,
        relatedId: params.relatedId,
        status: success ? NotificationStatus.SENT : NotificationStatus.FAILED,
        sentAt: success ? new Date() : null,
      },
    });
  }

  /**
   * Idempotencia diaria del cron (sección 10, Bloque 8): `true` si ya existe
   * una `Notification` de este `type` + `relatedId` para el usuario, creada
   * hoy (UTC). El schema no tiene un campo dedicado para esto (regla
   * absoluta #1) — se apoya en `createdAt`.
   */
  async existsToday(userId: string, type: string, relatedId: string): Promise<boolean> {
    return this.existsSince(userId, type, relatedId, startOfUtcDay());
  }

  /**
   * Igual que `existsToday` pero con un límite de fecha inferior arbitrario.
   * Usado por `NotificationsCronService.runMonthlyIpcAlerts` (Bloque 11) con
   * `startOfUtcMonth()` para no re-notificar el mismo contrato el mismo mes,
   * sin agregar ningún campo nuevo al schema (regla absoluta #1) — mismo
   * patrón que la idempotencia diaria del Bloque 8.
   */
  async existsSince(
    userId: string,
    type: string,
    relatedId: string,
    since: Date,
  ): Promise<boolean> {
    const count = await this.prisma.notification.count({
      where: { userId, type, relatedId, createdAt: { gte: since } },
    });
    return count > 0;
  }

  /** GET /api/notifications — paginado, filtro read/unread + conteo de no leídas. */
  async findMany(
    userId: string,
    query: ListNotificationsQueryDto,
  ): Promise<PaginatedNotifications> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const readFilter: Prisma.NotificationWhereInput =
      query.read === 'true'
        ? { readAt: { not: null } }
        : query.read === 'false'
          ? { readAt: null }
          : {};

    const where: Prisma.NotificationWhereInput = { userId, ...readFilter };

    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);

    return { items, total, page, limit, unreadCount };
  }

  /** PATCH /api/notifications/:id/read */
  async markRead(userId: string, id: string): Promise<Notification> {
    const notification = await this.prisma.notification.findUnique({ where: { id } });

    if (!notification) {
      throw new NotFoundException('La notificación no existe');
    }
    if (notification.userId !== userId) {
      throw new ForbiddenException('No tienes permiso para modificar esta notificación');
    }
    if (notification.readAt) {
      return notification;
    }

    return this.prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
  }

  /** PATCH /api/notifications/read-all */
  async markAllRead(userId: string): Promise<{ updated: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updated: result.count };
  }

  /**
   * POST /api/notifications/push/subscribe — upsert por `endpoint` (sección
   * 7/9.5). El schema (sección 5) no declara `endpoint` como `@unique` en
   * `PushSubscription` (regla absoluta #1: no se agrega esa restricción sin
   * que el documento maestro la pida), así que el "upsert" se hace a nivel
   * de aplicación: se busca la suscripción existente por `endpoint` y se
   * actualiza (reasignando `userId` y refrescando las llaves) o se crea.
   */
  async subscribe(userId: string, dto: SubscribePushDto): Promise<PushSubscription> {
    const existing = await this.prisma.pushSubscription.findFirst({
      where: { endpoint: dto.endpoint },
    });

    if (existing) {
      return this.prisma.pushSubscription.update({
        where: { id: existing.id },
        data: { userId, p256dh: dto.keys.p256dh, auth: dto.keys.auth },
      });
    }

    return this.prisma.pushSubscription.create({
      data: { userId, endpoint: dto.endpoint, p256dh: dto.keys.p256dh, auth: dto.keys.auth },
    });
  }

  /** DELETE /api/notifications/push/unsubscribe */
  async unsubscribe(userId: string, dto: UnsubscribePushDto): Promise<{ removed: number }> {
    const result = await this.prisma.pushSubscription.deleteMany({
      where: { userId, endpoint: dto.endpoint },
    });
    return { removed: result.count };
  }

  /** GET /api/notifications/push/vapid-public-key */
  getVapidPublicKey(): { publicKey: string } {
    return { publicKey: this.webPushService.getPublicKey() };
  }

  // ─── Despacho por canal (privado) ──────────────────────────────────────

  private async dispatchPush(user: User, params: NotifyParams): Promise<void> {
    const notification = await this.createRecord(user.id, params, NotificationChannel.PUSH);
    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId: user.id },
    });

    if (subscriptions.length === 0) {
      await this.markStatus(notification.id, NotificationStatus.FAILED);
      return;
    }

    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const payload = { title: params.title, body: params.body, url: params.url ?? frontendUrl };

    let anySuccess = false;

    for (const subscription of subscriptions) {
      try {
        await this.webPushService.send(subscription, payload);
        anySuccess = true;
      } catch (error) {
        if (this.webPushService.isGoneError(error)) {
          await this.prisma.pushSubscription
            .delete({ where: { id: subscription.id } })
            .catch(() => undefined);
          this.logger.log(
            `Suscripción push ${subscription.id} eliminada: el navegador ya no la reconoce (404/410)`,
          );
        } else {
          this.logger.warn(
            `No se pudo enviar la notificación push a la suscripción ${subscription.id}: ` +
              (error instanceof Error ? error.message : String(error)),
          );
        }
      }
    }

    await this.markStatus(
      notification.id,
      anySuccess ? NotificationStatus.SENT : NotificationStatus.FAILED,
    );
  }

  private async dispatchEmail(user: User, params: NotifyParams): Promise<void> {
    const notification = await this.createRecord(user.id, params, NotificationChannel.EMAIL);

    const { subject, html } = notificationGenericTemplate({
      recipientName: user.name,
      title: params.title,
      body: params.body,
      ctaUrl: params.url,
    });

    const success = await this.mailService.send({ to: user.email, subject, html });
    await this.markStatus(
      notification.id,
      success ? NotificationStatus.SENT : NotificationStatus.FAILED,
    );
  }

  private async createRecord(
    userId: string,
    params: NotifyParams,
    channel: NotificationChannel,
  ): Promise<Notification> {
    return this.prisma.notification.create({
      data: {
        userId,
        type: params.type,
        channel,
        title: params.title,
        body: params.body,
        relatedEntity: params.relatedEntity,
        relatedId: params.relatedId,
        status: NotificationStatus.PENDING,
      },
    });
  }

  private async markStatus(id: string, status: NotificationStatus): Promise<void> {
    await this.prisma.notification.update({
      where: { id },
      data: { status, sentAt: status === NotificationStatus.SENT ? new Date() : null },
    });
  }
}
