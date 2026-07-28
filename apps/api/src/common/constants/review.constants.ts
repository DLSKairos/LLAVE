import { ContractStatus } from '@prisma/client';

/** Tipos de evento (`TimelineEvent.type`) registrados por el módulo reviews (Bloque 12, sección 7). */
export const REVIEW_TIMELINE_EVENT_TYPES = {
  TENANT_REVIEWED: 'TENANT_REVIEWED',
} as const;

/**
 * Estados de `Contract` en los que ya se puede calificar al arrendatario
 * (sección 7, Bloque 12): "al terminar el contrato", es decir cuando la
 * relación ya cerró — sea porque se agotó su vigencia (`EXPIRED`) o porque
 * se terminó anticipadamente (`TERMINATED`, ver `ContractsService.terminate`).
 * Un contrato en cualquier otro estado (incluido `ACTIVE`) responde 409.
 */
export const REVIEWABLE_CONTRACT_STATUSES: readonly ContractStatus[] = [
  ContractStatus.TERMINATED,
  ContractStatus.EXPIRED,
];
