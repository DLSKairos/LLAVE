import { ServiceType } from '@prisma/client';
import { IsEnum, IsString, MinLength } from 'class-validator';

/**
 * Campos de texto de `POST /api/service-bills` (multipart/form-data, la foto
 * viaja en el campo `photo`, ver `ServiceBillsController`).
 */
export class CreateServiceBillDto {
  @IsString({ message: 'El inmueble es requerido' })
  @MinLength(1, { message: 'El inmueble es requerido' })
  propertyId!: string;

  @IsEnum(ServiceType, { message: 'El tipo de servicio no es válido' })
  serviceType!: ServiceType;
}
