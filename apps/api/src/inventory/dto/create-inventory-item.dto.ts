import { InventoryItemCondition } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

/**
 * POST /api/inventory/:id/items — multipart/form-data (campo de archivo
 * opcional `photo`, sección 7/9.2, Bloque 6). Los campos numéricos llegan
 * como string desde el form-data; `ValidationPipe` los convierte
 * automáticamente (`transformOptions.enableImplicitConversion`, ver
 * `main.ts`).
 */
export class CreateInventoryItemDto {
  @IsString({ message: 'Ingresa el nombre del ítem' })
  @MinLength(1, { message: 'Ingresa el nombre del ítem' })
  name!: string;

  @IsOptional()
  @IsString({ message: 'La descripción no es válida' })
  description?: string;

  @IsEnum(InventoryItemCondition, { message: 'Selecciona una condición válida' })
  condition!: InventoryItemCondition;

  /** COP, entero, sin decimales (regla absoluta #5). */
  @IsInt({ message: 'El valor de reposición debe ser un número entero de pesos colombianos' })
  @Min(0, { message: 'El valor de reposición no puede ser negativo' })
  replacementValue!: number;
}
