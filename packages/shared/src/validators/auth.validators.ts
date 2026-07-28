import { z } from 'zod';
import { USER_ROLE } from '../constants/roles.constants';

/** Solo estos roles pueden auto-registrarse. TENANT se crea por invitación. */
const REGISTERABLE_ROLES = [USER_ROLE.LANDLORD, USER_ROLE.AGENCY_ADMIN] as const;

export const loginSchema = z.object({
  email: z.string().email({ message: 'Ingresa un correo electrónico válido' }),
  password: z.string().min(8, { message: 'La contraseña debe tener mínimo 8 caracteres' }),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().min(2, { message: 'Ingresa tu nombre completo' }),
  email: z.string().email({ message: 'Ingresa un correo electrónico válido' }),
  password: z.string().min(8, { message: 'La contraseña debe tener mínimo 8 caracteres' }),
  phone: z.string().optional(),
  role: z.enum(REGISTERABLE_ROLES, {
    errorMap: () => ({ message: 'Selecciona si eres arrendador o inmobiliaria' }),
  }),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email({ message: 'Ingresa un correo electrónico válido' }),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(1, { message: 'Token inválido' }),
  password: z.string().min(8, { message: 'La contraseña debe tener mínimo 8 caracteres' }),
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const magicLinkRequestSchema = z.object({
  email: z.string().email({ message: 'Ingresa un correo electrónico válido' }),
});
export type MagicLinkRequestInput = z.infer<typeof magicLinkRequestSchema>;

/** Aceptación de invitación (arrendatario o agente): `POST /api/auth/invite/accept`. */
export const acceptInvitationSchema = z.object({
  token: z.string().min(1, { message: 'El enlace de invitación no es válido' }),
  name: z.string().min(2, { message: 'Ingresa tu nombre completo' }),
  password: z.string().min(8, { message: 'La contraseña debe tener mínimo 8 caracteres' }),
});
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
