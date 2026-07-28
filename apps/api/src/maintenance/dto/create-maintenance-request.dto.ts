import { MaintenanceUrgency } from '@prisma/client';
import { IsEnum, IsString, MinLength } from 'class-validator';

/**
 * Campos de texto de `POST /api/maintenance` (multipart/form-data, las fotos
 * viajan en el campo `photos`, ver `MaintenanceController`).
 */
export class CreateMaintenanceRequestDto {
  @IsString({ message: 'El inmueble es requerido' })
  @MinLength(1, { message: 'El inmueble es requerido' })
  propertyId!: string;

  @IsString({ message: 'La descripción del daño es requerida' })
  @MinLength(10, { message: 'Describe el daño con al menos 10 caracteres' })
  description!: string;

  @IsEnum(MaintenanceUrgency, { message: 'Selecciona una urgencia válida' })
  urgencyReported!: MaintenanceUrgency;
}
