import { ContractStatus } from '@prisma/client';

/**
 * Estados de `Contract` que representan una relación arrendador-arrendatario
 * "activa" sobre un inmueble (sección 5/7 del documento maestro). Se usa en
 * dos lugares que deben permanecer sincronizados:
 *  - `PropertiesService`: un TENANT solo puede ver un inmueble si tiene un
 *    contrato en alguno de estos estados.
 *  - `PropertiesService.remove`: un inmueble NO se puede eliminar si tiene
 *    contratos en alguno de estos estados (409 Conflict).
 */
export const ACTIVE_CONTRACT_STATUSES: readonly ContractStatus[] = [
  ContractStatus.SENT,
  ContractStatus.SIGNED_BY_TENANT,
  ContractStatus.ACTIVE,
  ContractStatus.EXPIRING_SOON,
];
