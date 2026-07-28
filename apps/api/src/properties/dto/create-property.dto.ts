import { PropertyType, ServiceMode } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreatePropertyDto {
  @IsString({ message: 'Ingresa el nombre del inmueble' })
  @MinLength(2, { message: 'Ingresa el nombre del inmueble' })
  name!: string;

  @IsString({ message: 'Ingresa la dirección del inmueble' })
  @MinLength(3, { message: 'Ingresa la dirección del inmueble' })
  address!: string;

  @IsString({ message: 'Ingresa la ciudad del inmueble' })
  @MinLength(2, { message: 'Ingresa la ciudad del inmueble' })
  city!: string;

  @IsEnum(PropertyType, { message: 'Selecciona un tipo de inmueble válido' })
  type!: PropertyType;

  @IsOptional()
  @IsString({ message: 'La descripción no es válida' })
  description?: string;

  @IsOptional()
  @IsEnum(ServiceMode, { message: 'Selecciona un modo de servicio válido' })
  serviceMode?: ServiceMode;

  @IsOptional()
  @IsInt({ message: 'El número de unidades debe ser un número entero' })
  @Min(1, { message: 'El inmueble debe tener al menos una unidad' })
  serviceUnits?: number;
}
