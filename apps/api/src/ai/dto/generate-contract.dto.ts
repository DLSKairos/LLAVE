import { PropertyType } from '@prisma/client';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

/**
 * Body de `POST /api/ai/generate-contract`. Es el mismo conjunto de datos
 * que `ContractsService.create` le pasa a `AiService.generateContract`
 * directamente (inyección de servicio, sin pasar por HTTP) — este DTO
 * existe para permitir también una generación de vista previa standalone
 * desde el endpoint del módulo `ai` (sección 10, Bloque 5, paso 1).
 */
export class GenerateContractDto {
  @IsString({ message: 'Ingresa el nombre del arrendador' })
  @MinLength(2, { message: 'Ingresa el nombre del arrendador' })
  landlordName!: string;

  @IsEmail({}, { message: 'Ingresa un correo de arrendador válido' })
  landlordEmail!: string;

  @IsString({ message: 'Ingresa el nombre del arrendatario' })
  @MinLength(2, { message: 'Ingresa el nombre del arrendatario' })
  tenantName!: string;

  @IsEmail({}, { message: 'Ingresa un correo de arrendatario válido' })
  tenantEmail!: string;

  @IsString({ message: 'Ingresa el nombre del inmueble' })
  propertyName!: string;

  @IsString({ message: 'Ingresa la dirección del inmueble' })
  propertyAddress!: string;

  @IsString({ message: 'Ingresa la ciudad del inmueble' })
  propertyCity!: string;

  @IsEnum(PropertyType, { message: 'Selecciona un tipo de inmueble válido' })
  propertyType!: PropertyType;

  @IsInt({ message: 'El canon debe ser un número entero de pesos colombianos' })
  @Min(1, { message: 'El canon debe ser mayor a 0' })
  canon!: number;

  @IsISO8601({}, { message: 'La fecha de inicio no es válida' })
  startDate!: string;

  @IsISO8601({}, { message: 'La fecha de finalización no es válida' })
  endDate!: string;

  @IsInt({ message: 'El depósito debe ser un número entero de pesos colombianos' })
  @Min(0, { message: 'El depósito no puede ser negativo' })
  depositAmount!: number;

  @IsBoolean({ message: 'Indica si el depósito es requerido' })
  depositRequired!: boolean;

  @IsOptional()
  @IsString({ message: 'Las condiciones especiales no son válidas' })
  specialConditions?: string;
}
