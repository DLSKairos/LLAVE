import { IsBoolean, IsInt, IsISO8601, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateContractDto {
  @IsString({ message: 'Selecciona un inmueble' })
  @MinLength(1, { message: 'Selecciona un inmueble' })
  propertyId!: string;

  @IsString({ message: 'Selecciona un arrendatario' })
  @MinLength(1, { message: 'Selecciona un arrendatario' })
  tenantId!: string;

  /** COP, entero, sin decimales (regla absoluta #5). */
  @IsInt({ message: 'El canon debe ser un número entero de pesos colombianos' })
  @Min(1, { message: 'El canon debe ser mayor a 0' })
  canon!: number;

  @IsISO8601({}, { message: 'La fecha de inicio no es válida' })
  startDate!: string;

  @IsISO8601({}, { message: 'La fecha de finalización no es válida' })
  endDate!: string;

  @IsOptional()
  @IsInt({ message: 'El depósito debe ser un número entero de pesos colombianos' })
  @Min(0, { message: 'El depósito no puede ser negativo' })
  depositAmount?: number;

  @IsOptional()
  @IsBoolean({ message: 'Indica si el depósito es requerido' })
  depositRequired?: boolean;

  @IsOptional()
  @IsString({ message: 'Las condiciones especiales no son válidas' })
  specialConditions?: string;
}
