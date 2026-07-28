/**
 * Tipos de evento (`TimelineEvent.type`) registrados por el módulo
 * properties (Bloque 4). El campo es un `String` libre en el schema de
 * Prisma (no un enum), así que los bloques futuros (contratos, pagos,
 * mantenimiento, reseñas...) pueden agregar sus propios valores sin tocar
 * este archivo — se centralizan aquí únicamente los que emite este módulo.
 */
export const PROPERTY_TIMELINE_EVENT_TYPES = {
  PROPERTY_CREATED: 'PROPERTY_CREATED',
  PROPERTY_UPDATED: 'PROPERTY_UPDATED',
  PROPERTY_STATUS_CHANGED: 'PROPERTY_STATUS_CHANGED',
  PROPERTY_PHOTOS_ADDED: 'PROPERTY_PHOTOS_ADDED',
  PROPERTY_PHOTO_REMOVED: 'PROPERTY_PHOTO_REMOVED',
} as const;
