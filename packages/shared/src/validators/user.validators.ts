import { z } from 'zod';

/**
 * Edición del perfil propio (`PATCH /api/auth/me`) o de un miembro de la
 * agencia (`PATCH /api/users/:id`). Refleja `UpdateMeDto` / `UpdateUserDto`.
 * `phone` y `avatarUrl` aceptan cadena vacía en el formulario: el frontend
 * los convierte a `undefined` antes de enviarlos, ya que el backend valida
 * `avatarUrl` como URL cuando está presente.
 */
export const updateProfileSchema = z.object({
  name: z.string().min(2, { message: 'Ingresa tu nombre completo' }),
  phone: z.string().optional().or(z.literal('')),
  avatarUrl: z
    .string()
    .url({ message: 'La URL de la foto de perfil no es válida' })
    .optional()
    .or(z.literal('')),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/** Invitación por correo (arrendatario o agente): `POST /api/users/invite-tenant`, `POST /api/agency/invite-agent`. */
export const inviteEmailSchema = z.object({
  email: z.string().email({ message: 'Ingresa un correo electrónico válido' }),
});
export type InviteEmailInput = z.infer<typeof inviteEmailSchema>;
