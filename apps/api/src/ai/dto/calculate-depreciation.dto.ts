import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsInt,
  IsISO8601,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

class DepreciationItemDto {
  @IsString({ message: 'El id del ítem es requerido' })
  @MinLength(1, { message: 'El id del ítem es requerido' })
  itemId!: string;

  @IsString({ message: 'El nombre del ítem es requerido' })
  @MinLength(1, { message: 'El nombre del ítem es requerido' })
  name!: string;

  /** COP, entero, sin decimales (regla absoluta #5). */
  @IsInt({ message: 'El valor de reposición debe ser un número entero de pesos colombianos' })
  @Min(0, { message: 'El valor de reposición no puede ser negativo' })
  originalValue!: number;
}

/**
 * Body de `POST /api/ai/calculate-depreciation`. Mismo conjunto de datos que
 * `InventoryService.calculateDepreciation` le pasa a `AiService` directamente
 * (inyección de servicio) — este DTO existe para permitir también un cálculo
 * standalone desde el endpoint del módulo `ai` (sección 7/9.3, Bloque 6).
 */
export class CalculateDepreciationDto {
  @ValidateNested({ each: true })
  @Type(() => DepreciationItemDto)
  @ArrayMinSize(1, { message: 'Debes incluir al menos un ítem' })
  items!: DepreciationItemDto[];

  @IsISO8601({}, { message: 'La fecha de entrega no es válida' })
  deliveryDate!: string;

  @IsISO8601({}, { message: 'La fecha de devolución no es válida' })
  returnDate!: string;
}
