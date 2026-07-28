import { ServiceType } from '@prisma/client';

/**
 * Estados de `ServiceBill.status` (sección 5, campo `String` libre — no un
 * enum de Prisma). Ciclo de vida (sección 7, Bloque 9):
 * `pending` (subido, con o sin análisis de IA) → `split` (dividido entre
 * unidades) → `notified` (cada arrendatario ya fue notificado de su parte).
 * `paid` queda reservado para uso futuro (marcar el recibo como
 * efectivamente pagado por todos los arrendatarios) — no se implementa en
 * este bloque porque no hay un flujo de pago de servicios públicos definido
 * en la sección 7 (a diferencia de `Payment`, que sí tiene su propio ciclo
 * con ePayco).
 */
export const SERVICE_BILL_STATUSES = {
  PENDING: 'pending',
  SPLIT: 'split',
  NOTIFIED: 'notified',
  PAID: 'paid',
} as const;

export type ServiceBillStatus = (typeof SERVICE_BILL_STATUSES)[keyof typeof SERVICE_BILL_STATUSES];

/** Tipos de evento (`TimelineEvent.type`) registrados por `ServiceBillsService` (Bloque 9). */
export const SERVICE_BILL_TIMELINE_EVENT_TYPES = {
  SERVICE_BILL_UPLOADED: 'SERVICE_BILL_UPLOADED',
  SERVICE_BILL_UPDATED: 'SERVICE_BILL_UPDATED',
  SERVICE_BILL_SPLIT: 'SERVICE_BILL_SPLIT',
  SERVICE_BILL_NOTIFIED: 'SERVICE_BILL_NOTIFIED',
} as const;

/** Etiqueta en español colombiano de cada `ServiceType`, usada en notificaciones y timeline. */
export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  [ServiceType.WATER]: 'agua',
  [ServiceType.ELECTRICITY]: 'energía',
  [ServiceType.GAS]: 'gas',
  [ServiceType.INTERNET]: 'internet',
  [ServiceType.ADMINISTRATION]: 'administración',
  [ServiceType.OTHER]: 'otro servicio',
};
