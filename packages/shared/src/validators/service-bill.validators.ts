import { z } from 'zod';
import { SERVICE_TYPE, type ServiceType } from '../constants/enums.constants';
import { PERIOD_REGEX } from './payment.validators';

const SERVICE_TYPE_VALUES = Object.values(SERVICE_TYPE) as [ServiceType, ...ServiceType[]];

/** Paso "Tipo de servicio" del flujo de subida de recibo (sección 8.2/8.3, Bloque 9). */
export const serviceBillTypeSchema = z.object({
  serviceType: z.enum(SERVICE_TYPE_VALUES, { message: 'Selecciona un tipo de servicio válido' }),
});
export type ServiceBillTypeInput = z.infer<typeof serviceBillTypeSchema>;

/**
 * Corrección de los datos extraídos por la IA (sección 7). Refleja
 * `UpdateServiceBillDto` — no incluye `serviceType`, que ya se fija al subir
 * el recibo y no tiene sentido cambiarlo en esta pantalla de corrección.
 */
export const serviceBillCorrectionSchema = z.object({
  totalAmount: z.coerce
    .number({ invalid_type_error: 'Ingresa el monto total' })
    .int({ message: 'El monto debe ser un número entero de pesos colombianos' })
    .min(1, { message: 'El monto debe ser mayor a cero' }),
  dueDate: z.string().min(1, { message: 'Selecciona la fecha de vencimiento' }),
  billingPeriod: z
    .string()
    .regex(PERIOD_REGEX, { message: 'El período debe tener el formato YYYY-MM' }),
});
export type ServiceBillCorrectionInput = z.infer<typeof serviceBillCorrectionSchema>;

/** Modal "Agregar unidad" del gestor de `ServiceUnit` (sección 7, Bloque 9). Refleja `CreateServiceUnitDto`. */
export const createServiceUnitSchema = z.object({
  unitName: z.string().min(1, { message: 'Ingresa el nombre de la unidad' }),
  persons: z.coerce
    .number({ invalid_type_error: 'Ingresa el número de personas' })
    .int({ message: 'El número de personas debe ser un número entero' })
    .min(1, { message: 'Debe haber al menos 1 persona' }),
});
export type CreateServiceUnitInput = z.infer<typeof createServiceUnitSchema>;
