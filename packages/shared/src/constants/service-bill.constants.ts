/**
 * Estados de `ServiceBill.status` (sección 5 — campo `String` libre, no un
 * enum de Prisma; por eso vive en su propio archivo y no en
 * `enums.constants.ts`, que solo espeja enums reales de Prisma). Espejo
 * exacto de `SERVICE_BILL_STATUSES` de
 * `apps/api/src/common/constants/service-bill.constants.ts`, para que el
 * frontend pueda mostrar el badge de estado sin repetir los strings mágicos.
 *
 * Ciclo de vida (sección 7, Bloque 9): "pending" (subido, con o sin análisis
 * de IA) → "split" (dividido entre unidades) → "notified" (cada arrendatario
 * ya fue notificado de su parte). "paid" queda reservado para uso futuro.
 */
export const SERVICE_BILL_STATUS = {
  PENDING: 'pending',
  SPLIT: 'split',
  NOTIFIED: 'notified',
  PAID: 'paid',
} as const;

export type ServiceBillStatus = (typeof SERVICE_BILL_STATUS)[keyof typeof SERVICE_BILL_STATUS];

export const SERVICE_BILL_STATUS_LABELS: Record<ServiceBillStatus, string> = {
  pending: 'Pendiente',
  split: 'Dividido',
  notified: 'Notificado',
  paid: 'Pagado',
};
