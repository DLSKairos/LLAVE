import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';

/**
 * Restringe el acceso a una ruta a los roles indicados. Debe combinarse con
 * `RolesGuard`. Uso: `@Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN)`.
 */
export const Roles = (...roles: UserRole[]): ReturnType<typeof SetMetadata> =>
  SetMetadata(ROLES_KEY, roles);
