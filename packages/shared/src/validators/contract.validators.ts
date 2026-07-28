import { z } from 'zod';

/** Paso 1 del wizard de creación de contrato (`/landlord/contracts/new`): selección del inmueble. */
export const contractPropertyStepSchema = z.object({
  propertyId: z.string().min(1, { message: 'Selecciona un inmueble' }),
});
export type ContractPropertyStepInput = z.infer<typeof contractPropertyStepSchema>;

/**
 * Paso 3 del wizard: condiciones del contrato (canon, fechas, depósito,
 * condiciones especiales). Refleja `CreateContractDto` sin `propertyId` ni
 * `tenantId`, que se resuelven en los pasos 1 y 2.
 */
export const contractConditionsStepSchema = z
  .object({
    canon: z.coerce
      .number({ invalid_type_error: 'El canon debe ser un número' })
      .int({ message: 'El canon debe ser un número entero de pesos colombianos' })
      .min(1, { message: 'El canon debe ser mayor a 0' }),
    startDate: z.string().min(1, { message: 'Selecciona la fecha de inicio' }),
    endDate: z.string().min(1, { message: 'Selecciona la fecha de finalización' }),
    depositAmount: z.coerce
      .number({ invalid_type_error: 'El depósito debe ser un número' })
      .int({ message: 'El depósito debe ser un número entero de pesos colombianos' })
      .min(0, { message: 'El depósito no puede ser negativo' })
      .default(0),
    depositRequired: z.boolean().default(true),
    specialConditions: z.string().optional().or(z.literal('')),
  })
  .refine((values) => new Date(values.endDate).getTime() > new Date(values.startDate).getTime(), {
    message: 'La fecha de finalización debe ser posterior a la fecha de inicio',
    path: ['endDate'],
  });
export type ContractConditionsStepInput = z.infer<typeof contractConditionsStepSchema>;
