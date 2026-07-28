import type { NotificationChannel, NotificationStatus } from '../constants/enums.constants';

/**
 * Representación de una notificación, compartida entre frontend y backend.
 * Refleja el modelo `Notification` de prisma/schema.prisma (sección 5). El
 * campo `type` es un string libre (ver `NOTIFICATION_TYPES` en
 * `apps/api/src/common/constants/notification.constants.ts`) — el frontend
 * lo usa solo para elegir un ícono, sin depender de sus valores exactos.
 */
export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  channel: NotificationChannel;
  title: string;
  body: string;
  relatedEntity: string | null;
  relatedId: string | null;
  status: NotificationStatus;
  sentAt: string | null;
  readAt: string | null;
  createdAt: string;
}

/** Respuesta de `GET /api/notifications` (sección 7, Bloque 8). */
export interface PaginatedNotifications {
  items: NotificationItem[];
  total: number;
  page: number;
  limit: number;
  unreadCount: number;
}

/** Filtros/paginación de `GET /api/notifications` (refleja `ListNotificationsQueryDto`). */
export interface NotificationFilters {
  read?: 'true' | 'false';
  page?: number;
  limit?: number;
}

/** Respuesta de `PATCH /api/notifications/read-all`. */
export interface MarkAllNotificationsReadResult {
  updated: number;
}

/** Llaves de una suscripción push del navegador (`PushSubscription.toJSON().keys`). */
export interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

/** Payload de `POST /api/notifications/push/subscribe` (refleja `SubscribePushDto`, sección 9.5). */
export interface SubscribePushPayload {
  endpoint: string;
  keys: PushSubscriptionKeys;
}

/** Payload de `DELETE /api/notifications/push/unsubscribe` (refleja `UnsubscribePushDto`). */
export interface UnsubscribePushPayload {
  endpoint: string;
}

/** Respuesta de `DELETE /api/notifications/push/unsubscribe`. */
export interface UnsubscribePushResult {
  removed: number;
}

/** Respuesta de `GET /api/notifications/push/vapid-public-key` (pública). */
export interface VapidPublicKeyResult {
  publicKey: string;
}
