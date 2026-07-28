/**
 * Tipos de evento (`TimelineEvent.type`) registrados por el módulo payments
 * (Bloque 7, sección 7). Mismo patrón que `CONTRACT_TIMELINE_EVENT_TYPES`:
 * el campo es un `String` libre en el schema de Prisma.
 */
export const PAYMENT_TIMELINE_EVENT_TYPES = {
  PAYMENT_GENERATED: 'PAYMENT_GENERATED',
  PAYMENT_CONFIRMED: 'PAYMENT_CONFIRMED',
  PAYMENT_REJECTED: 'PAYMENT_REJECTED',
} as const;
