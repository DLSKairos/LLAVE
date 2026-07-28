/**
 * Tipos de evento (`TimelineEvent.type`) registrados por el módulo
 * inventory (Bloque 6) sobre el inmueble relacionado (regla absoluta #11).
 * Mismo patrón que `CONTRACT_TIMELINE_EVENT_TYPES`: el campo es un `String`
 * libre en Prisma, así que cada módulo centraliza aquí únicamente los
 * valores que emite.
 */
export const INVENTORY_TIMELINE_EVENT_TYPES = {
  INVENTORY_CREATED: 'INVENTORY_CREATED',
  INVENTORY_ITEM_ADDED: 'INVENTORY_ITEM_ADDED',
  INVENTORY_ITEM_UPDATED: 'INVENTORY_ITEM_UPDATED',
  INVENTORY_ITEM_REMOVED: 'INVENTORY_ITEM_REMOVED',
  INVENTORY_SIGNED_BY_TENANT: 'INVENTORY_SIGNED_BY_TENANT',
  INVENTORY_SIGNED_BY_LANDLORD: 'INVENTORY_SIGNED_BY_LANDLORD',
  INVENTORY_CLOSED: 'INVENTORY_CLOSED',
  INVENTORY_DEPRECIATION_CALCULATED: 'INVENTORY_DEPRECIATION_CALCULATED',
} as const;
