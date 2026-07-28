/**
 * Espejo del enum `UserRole` definido en apps/api/prisma/schema.prisma.
 * Cualquier cambio en el schema de Prisma debe reflejarse aquí.
 */
export const USER_ROLE = {
  LANDLORD: 'LANDLORD',
  TENANT: 'TENANT',
  AGENCY_ADMIN: 'AGENCY_ADMIN',
  AGENT: 'AGENT',
  PROPERTY_OWNER: 'PROPERTY_OWNER',
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  LANDLORD: 'Arrendador',
  TENANT: 'Arrendatario',
  AGENCY_ADMIN: 'Administrador de inmobiliaria',
  AGENT: 'Agente de inmobiliaria',
  PROPERTY_OWNER: 'Propietario',
};
