import type { UserRole } from '../constants/roles.constants';

/**
 * Representación pública del usuario, compartida entre frontend y backend.
 * Refleja el modelo `User` de prisma/schema.prisma, sin campos sensibles
 * (passwordHash nunca se expone).
 */
export interface UserPublic {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  agencyId: string | null;
  createdAt: string;
  updatedAt: string;
}
