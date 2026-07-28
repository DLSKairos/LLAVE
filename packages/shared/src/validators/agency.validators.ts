import { z } from 'zod';

/**
 * Datos de la inmobiliaria: se usa tanto para crearla (`POST /api/agency`,
 * onboarding del AGENCY_ADMIN sin agencia aún) como para editarla
 * (`PATCH /api/agency`). Refleja `CreateAgencyDto` / `UpdateAgencyDto`.
 */
export const agencySchema = z.object({
  name: z.string().min(2, { message: 'Ingresa el nombre de la inmobiliaria' }),
  nit: z.string().optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  logoUrl: z.string().url({ message: 'La URL del logo no es válida' }).optional().or(z.literal('')),
});
export type AgencyFormInput = z.infer<typeof agencySchema>;
