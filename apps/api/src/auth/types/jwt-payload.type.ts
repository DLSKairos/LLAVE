import { UserRole } from '@prisma/client';

/** Payload firmado dentro del access token JWT. */
export interface JwtAccessPayload {
  sub: string;
  email: string;
  role: UserRole;
}

/** Payload firmado dentro del refresh token JWT. */
export interface JwtRefreshPayload {
  sub: string;
}

/** Payload firmado dentro del token de reset de contraseña. */
export interface PasswordResetPayload {
  sub: string;
  purpose: 'password-reset';
}

/** Usuario autenticado, adjuntado a `request.user` por `JwtStrategy`. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  agencyId: string | null;
}
