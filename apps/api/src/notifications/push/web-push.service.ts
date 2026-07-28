import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webpush from 'web-push';
import { AppConfig } from '../../config/configuration';

export interface PushSubscriptionKeys {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
}

/**
 * Envuelve el SDK `web-push` (sección 9.5 del documento maestro) con las
 * llaves VAPID de `AppConfig.vapid`.
 *
 * Modo desarrollo: si `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` no están
 * configuradas (vacías o el placeholder `"..."` del .env.example), se genera
 * un par de llaves VAPID real con `webpush.generateVAPIDKeys()` al arrancar
 * el proceso. Con ese par, el flujo de envío sigue siendo real hasta donde
 * es posible sin credenciales de producción: se firma y cifra el payload
 * exactamente igual que en producción y se hace la petición HTTP real al
 * endpoint de la suscripción — lo único que "falla" en modo dev es que el
 * par de llaves es efímero (se regenera en cada reinicio del proceso, así
 * que suscripciones guardadas en un arranque previo dejan de ser válidas) y
 * que endpoints de prueba/dummy (no de un navegador real) no aceptarán la
 * petición. `NotificationsService` maneja esos fallos sin romper el flujo
 * que disparó la notificación (`Notification.status` queda en `FAILED`).
 */
@Injectable()
export class WebPushService {
  private readonly logger = new Logger(WebPushService.name);
  private readonly publicKey: string;
  private readonly devMode: boolean;

  constructor(configService: ConfigService<AppConfig, true>) {
    const { publicKey, privateKey, subject } = configService.get('vapid', { infer: true });
    this.devMode = this.isPlaceholder(publicKey) || this.isPlaceholder(privateKey);

    if (this.devMode) {
      const generated = webpush.generateVAPIDKeys();
      this.publicKey = generated.publicKey;
      webpush.setVapidDetails(subject, generated.publicKey, generated.privateKey);
      this.logger.warn(
        'VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY no están configuradas. Se generó un par de ' +
          'llaves VAPID de desarrollo en memoria (válido solo mientras viva este proceso). ' +
          'El envío push sigue un flujo real de cifrado/firma contra el endpoint de cada ' +
          'suscripción (modo desarrollo).',
      );
    } else {
      this.publicKey = publicKey;
      webpush.setVapidDetails(subject, publicKey, privateKey);
    }
  }

  /** GET /api/notifications/push/vapid-public-key — llave pública para `pushManager.subscribe`. */
  getPublicKey(): string {
    return this.publicKey;
  }

  /** Envía el payload cifrado a una suscripción puntual. Propaga cualquier error (ver `isGoneError`). */
  async send(subscription: PushSubscriptionKeys, payload: PushPayload): Promise<void> {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      JSON.stringify(payload),
    );
  }

  /**
   * `true` si el error indica que la suscripción ya no existe en el
   * navegador (404/410) — en ese caso `NotificationsService` la elimina de
   * la base de datos en lugar de reintentar.
   */
  isGoneError(error: unknown): boolean {
    return (
      error instanceof webpush.WebPushError &&
      (error.statusCode === 404 || error.statusCode === 410)
    );
  }

  private isPlaceholder(value: string): boolean {
    return !value || value.trim() === '' || value.trim() === '...';
  }
}
