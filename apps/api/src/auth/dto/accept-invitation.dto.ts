import { IsString, MinLength } from 'class-validator';

/**
 * Body de `POST /api/auth/invite/accept`. Alimenta tanto la invitación de
 * arrendatario (`POST /api/users/invite-tenant`) como la de agente
 * (`POST /api/agency/invite-agent`) — ambas emiten el mismo tipo de token
 * (tabla `MagicLink` con expiración extendida) y este endpoint es agnóstico
 * al rol del usuario invitado.
 */
export class AcceptInvitationDto {
  @IsString({ message: 'El token de invitación no es válido' })
  token!: string;

  @IsString({ message: 'Ingresa tu nombre completo' })
  @MinLength(2, { message: 'Ingresa tu nombre completo' })
  name!: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener mínimo 8 caracteres' })
  password!: string;
}
