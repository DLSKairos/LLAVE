import { MaintenanceStatus, MaintenanceUrgency } from '@prisma/client';

/** Tipos de evento (`TimelineEvent.type`) registrados por `MaintenanceService` (Bloque 10). */
export const MAINTENANCE_TIMELINE_EVENT_TYPES = {
  MAINTENANCE_REPORTED: 'MAINTENANCE_REPORTED',
  MAINTENANCE_STATUS_UPDATED: 'MAINTENANCE_STATUS_UPDATED',
  MAINTENANCE_PHOTOS_ADDED: 'MAINTENANCE_PHOTOS_ADDED',
} as const;

/**
 * Orden de `MaintenanceStatus` (sección 5/7) usado para validar que
 * `PATCH /api/maintenance/:id/status` solo avance, nunca retroceda:
 * `REPORTED` → `IN_REVIEW` → `IN_PROGRESS` → `SOLVED`. Se permite saltar
 * estados hacia adelante (p. ej. `REPORTED` → `IN_PROGRESS` directo);
 * `SOLVED` es terminal — desde ahí ninguna transición es válida.
 */
export const MAINTENANCE_STATUS_ORDER: readonly MaintenanceStatus[] = [
  MaintenanceStatus.REPORTED,
  MaintenanceStatus.IN_REVIEW,
  MaintenanceStatus.IN_PROGRESS,
  MaintenanceStatus.SOLVED,
];

/** Etiqueta en español colombiano de cada `MaintenanceUrgency`, usada en notificaciones y emails. */
export const MAINTENANCE_URGENCY_LABELS: Record<MaintenanceUrgency, string> = {
  [MaintenanceUrgency.LOW]: 'baja',
  [MaintenanceUrgency.MEDIUM]: 'media',
  [MaintenanceUrgency.HIGH]: 'alta',
};

/** Etiqueta en español colombiano de cada `MaintenanceStatus`, usada en notificaciones y timeline. */
export const MAINTENANCE_STATUS_LABELS: Record<MaintenanceStatus, string> = {
  [MaintenanceStatus.REPORTED]: 'reportado',
  [MaintenanceStatus.IN_REVIEW]: 'en revisión',
  [MaintenanceStatus.IN_PROGRESS]: 'en progreso',
  [MaintenanceStatus.SOLVED]: 'resuelto',
};
