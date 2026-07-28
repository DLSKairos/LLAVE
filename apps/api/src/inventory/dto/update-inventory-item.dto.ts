import { InventoryItemCondition } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

/** PATCH /api/inventory/:id/items/:itemId — mismos campos que la creación, todos opcionales. */
export class UpdateInventoryItemDto {
  @IsOptional()
  @IsString({ message: 'Ingresa el nombre del ítem' })
  @MinLength(1, { message: 'Ingresa el nombre del ítem' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'La descripción no es válida' })
  description?: string;

  @IsOptional()
  @IsEnum(InventoryItemCondition, { message: 'Selecciona una condición válida' })
  condition?: InventoryItemCondition;

  @IsOptional()
  @IsInt({ message: 'El valor de reposición debe ser un número entero de pesos colombianos' })
  @Min(0, { message: 'El valor de reposición no puede ser negativo' })
  replacementValue?: number;
}
