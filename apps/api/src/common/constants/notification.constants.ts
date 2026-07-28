/**
 * Tipos de notificación (`Notification.type`, Bloque 8) emitidos por
 * `NotificationsService.notify()`. Igual que los `TimelineEvent.type` de los
 * demás módulos, el campo es un `String` libre en el schema de Prisma
 * (sección 5) — este archivo centraliza los valores conocidos para no
 * repetir strings mágicos entre `ContractsService`, `PaymentsService` y
 * `NotificationsCronService`.
 */
export const NOTIFICATION_TYPES = {
  CONTRACT_SENT: 'CONTRACT_SENT',
  CONTRACT_SIGNED: 'CONTRACT_SIGNED',
  CONTRACT_TERMINATED: 'CONTRACT_TERMINATED',
  CONTRACT_EXPIRING_SOON: 'CONTRACT_EXPIRING_SOON',
  CONTRACT_EXPIRED: 'CONTRACT_EXPIRED',
  /** Bloque 11: renovación iniciada (`ContractsService.renew`), notifica al arrendatario. */
  CONTRACT_RENEWED: 'CONTRACT_RENEWED',
  /** Bloque 11: estimado mensual de IPC al arrendador (`NotificationsCronService.runMonthlyIpcAlerts`). */
  IPC_RENEWAL_ESTIMATE: 'IPC_RENEWAL_ESTIMATE',
  PAYMENT_GENERATED: 'PAYMENT_GENERATED',
  PAYMENT_CONFIRMED: 'PAYMENT_CONFIRMED',
  PAYMENT_REMINDER: 'PAYMENT_REMINDER',
  PAYMENT_DUE_TODAY: 'PAYMENT_DUE_TODAY',
  PAYMENT_OVERDUE: 'PAYMENT_OVERDUE',
  PAYMENT_OVERDUE_DAILY: 'PAYMENT_OVERDUE_DAILY',
  SERVICE_BILL_SPLIT_NOTIFIED: 'SERVICE_BILL_SPLIT_NOTIFIED',
  MAINTENANCE_REPORTED: 'MAINTENANCE_REPORTED',
  MAINTENANCE_STATUS_UPDATED: 'MAINTENANCE_STATUS_UPDATED',
  /** Bloque 12: el arrendatario recibió una calificación al terminar su contrato (`ReviewsService.create`). */
  TENANT_REVIEW_RECEIVED: 'TENANT_REVIEW_RECEIVED',
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

/** Valores usados en `Notification.relatedEntity` (sección 5). */
export const NOTIFICATION_RELATED_ENTITIES = {
  CONTRACT: 'Contract',
  PAYMENT: 'Payment',
  SERVICE_BILL: 'ServiceBill',
  MAINTENANCE: 'MaintenanceRequest',
  TENANT_REVIEW: 'TenantReview',
} as const;
