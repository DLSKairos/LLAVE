import { Type } from 'class-transformer';
import { PropertyStatus, PropertyType } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListPropertiesQueryDto {
  @IsOptional()
  @IsEnum(PropertyType, { message: 'El tipo de inmueble no es válido' })
  type?: PropertyType;

  @IsOptional()
  @IsEnum(PropertyStatus, { message: 'El estado de inmueble no es válido' })
  status?: PropertyStatus;

  @IsOptional()
  @IsString({ message: 'La ciudad no es válida' })
  city?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La página debe ser un número entero' })
  @Min(1, { message: 'La página debe ser mayor o igual a 1' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El límite debe ser un número entero' })
  @Min(1, { message: 'El límite debe ser mayor o igual a 1' })
  @Max(100, { message: 'El límite no puede ser mayor a 100' })
  limit?: number;
}
