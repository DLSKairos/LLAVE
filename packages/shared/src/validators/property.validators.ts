import { z } from 'zod';
import {
  PROPERTY_STATUS,
  PROPERTY_TYPE,
  SERVICE_MODE,
  type PropertyStatus,
  type PropertyType,
  type ServiceMode,
} from '../constants/enums.constants';

// Los valores se castean preservando el tipo literal (`PropertyType`, etc.)
// en lugar de ensancharlos a `string`, para que `z.infer` produzca uniones
// literales utilizables directamente en los `<Select>` del frontend.
const PROPERTY_TYPE_VALUES = Object.values(PROPERTY_TYPE) as [PropertyType, ...PropertyType[]];
const PROPERTY_STATUS_VALUES = Object.values(PROPERTY_STATUS) as [
  PropertyStatus,
  ...PropertyStatus[],
];
const SERVICE_MODE_VALUES = Object.values(SERVICE_MODE) as [ServiceMode, ...ServiceMode[]];

/** Paso 1 del wizard de creación de inmueble (`/landlord/properties/new`): información básica. */
export const propertyBasicInfoSchema = z.object({
  name: z.string().min(2, { message: 'Ingresa el nombre del inmueble' }),
  address: z.string().min(3, { message: 'Ingresa la dirección del inmueble' }),
  city: z.string().min(2, { message: 'Ingresa la ciudad del inmueble' }),
  type: z.enum(PROPERTY_TYPE_VALUES, { message: 'Selecciona un tipo de inmueble válido' }),
  description: z.string().optional().or(z.literal('')),
});
export type PropertyBasicInfoInput = z.infer<typeof propertyBasicInfoSchema>;

/** Paso 3 del wizard: configuración de servicios (sección 8.2). */
export const propertyServiceConfigSchema = z.object({
  serviceMode: z.enum(SERVICE_MODE_VALUES, { message: 'Selecciona un modo de servicio válido' }),
  serviceUnits: z.coerce
    .number({ invalid_type_error: 'El número de unidades debe ser un número' })
    .int({ message: 'El número de unidades debe ser un número entero' })
    .min(1, { message: 'El inmueble debe tener al menos una unidad' }),
});
export type PropertyServiceConfigInput = z.infer<typeof propertyServiceConfigSchema>;

/** Payload completo del wizard, equivalente a `CreatePropertyDto`. */
export const createPropertySchema = propertyBasicInfoSchema.merge(propertyServiceConfigSchema);
export type CreatePropertyInput = z.infer<typeof createPropertySchema>;

/**
 * Formulario de edición (`/landlord/properties/:id/edit`): mismos campos del
 * wizard (pasos 1 y 3) más el estado del inmueble. Equivalente a
 * `UpdatePropertyDto`.
 */
export const updatePropertySchema = propertyBasicInfoSchema
  .merge(propertyServiceConfigSchema)
  .extend({
    status: z.enum(PROPERTY_STATUS_VALUES, { message: 'Selecciona un estado de inmueble válido' }),
  });
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
