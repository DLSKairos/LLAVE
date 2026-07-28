/**
 * Tipos de evento (`TimelineEvent.type`) registrados por el módulo
 * contracts (Bloque 5) sobre el inmueble relacionado (regla absoluta #11).
 * Mismo patrón que `PROPERTY_TIMELINE_EVENT_TYPES`: el campo es un `String`
 * libre en Prisma, así que cada módulo centraliza aquí únicamente los
 * valores que emite.
 *
 * `CONTRACT_RENEWED` también se usa como mecanismo de enlace entre el
 * contrato original y su renovación: el schema no tiene un campo FK para
 * esto (regla absoluta #1, no inventar campos), así que `metadata` guarda
 * `{ previousContractId, newContractId }` y `ContractsService.sign` lo
 * consulta para expirar el contrato anterior cuando el nuevo se activa.
 */
export const CONTRACT_TIMELINE_EVENT_TYPES = {
  CONTRACT_CREATED: 'CONTRACT_CREATED',
  CONTRACT_UPDATED: 'CONTRACT_UPDATED',
  CONTRACT_SENT: 'CONTRACT_SENT',
  CONTRACT_SIGNED_BY_TENANT: 'CONTRACT_SIGNED_BY_TENANT',
  CONTRACT_SIGNED_BY_LANDLORD: 'CONTRACT_SIGNED_BY_LANDLORD',
  CONTRACT_ACTIVATED: 'CONTRACT_ACTIVATED',
  CONTRACT_PDF_GENERATED: 'CONTRACT_PDF_GENERATED',
  CONTRACT_RENEWED: 'CONTRACT_RENEWED',
  CONTRACT_EXPIRING_SOON: 'CONTRACT_EXPIRING_SOON',
  CONTRACT_EXPIRED: 'CONTRACT_EXPIRED',
  CONTRACT_TERMINATED: 'CONTRACT_TERMINATED',
  SERVICE_UNIT_ADDED: 'SERVICE_UNIT_ADDED',
  SERVICE_UNIT_REMOVED: 'SERVICE_UNIT_REMOVED',
  /** Bloque 11: emitido por `NotificationsCronService.runMonthlyIpcAlerts` cuando un contrato vence en ≤30 días. */
  IPC_RENEWAL_UPCOMING: 'IPC_RENEWAL_UPCOMING',
} as const;
