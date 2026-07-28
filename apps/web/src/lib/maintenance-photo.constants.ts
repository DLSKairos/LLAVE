/**
 * Límites de subida de fotos de reportes de mantenimiento, espejo de las
 * validaciones del backend (`MaintenanceController`, sección 7, Bloque 10):
 * 1 a 5 fotos por reporte, máximo 10MB cada una.
 */
export const MIN_MAINTENANCE_PHOTOS = 1;
export const MAX_MAINTENANCE_PHOTOS = 5;
export const MAX_MAINTENANCE_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_MAINTENANCE_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

export function isAllowedMaintenancePhoto(file: File): boolean {
  return (
    ALLOWED_MAINTENANCE_PHOTO_MIME_TYPES.includes(file.type) &&
    file.size <= MAX_MAINTENANCE_PHOTO_SIZE_BYTES
  );
}
