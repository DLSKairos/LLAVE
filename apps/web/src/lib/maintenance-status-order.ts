import { MAINTENANCE_STATUS, type MaintenanceStatus } from '@llave/shared';

/**
 * Orden de `MaintenanceStatus` usado por el frontend para calcular las
 * transiciones válidas hacia adelante en `UpdateMaintenanceStatusDialog`.
 * Espejo de `MAINTENANCE_STATUS_ORDER` de
 * `apps/api/src/common/constants/maintenance.constants.ts` — el backend es
 * quien valida de verdad (regla absoluta #12), esto solo evita ofrecer en la
 * UI un estado que el backend rechazaría.
 */
export const MAINTENANCE_STATUS_ORDER: readonly MaintenanceStatus[] = [
  MAINTENANCE_STATUS.REPORTED,
  MAINTENANCE_STATUS.IN_REVIEW,
  MAINTENANCE_STATUS.IN_PROGRESS,
  MAINTENANCE_STATUS.SOLVED,
];

/** Estados hacia los que se puede avanzar desde `current` (vacío si ya está `SOLVED`). */
export function getForwardStatuses(current: MaintenanceStatus): MaintenanceStatus[] {
  const currentIndex = MAINTENANCE_STATUS_ORDER.indexOf(current);
  return MAINTENANCE_STATUS_ORDER.filter((_, index) => index > currentIndex);
}

/** Siguiente estado sugerido (el inmediato después del actual), o `undefined` si ya está `SOLVED`. */
export function getNextSuggestedStatus(current: MaintenanceStatus): MaintenanceStatus | undefined {
  return getForwardStatuses(current)[0];
}
