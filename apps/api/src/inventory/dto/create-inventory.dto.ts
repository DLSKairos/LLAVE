import { InventoryType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';

/** POST /api/inventory — crea un acta de entrega o devolución (sección 7, Bloque 6). */
export class CreateInventoryDto {
  @IsString({ message: 'Selecciona un contrato' })
  @MinLength(1, { message: 'Selecciona un contrato' })
  contractId!: string;

  @IsEnum(InventoryType, { message: 'Selecciona un tipo de acta válido' })
  type!: InventoryType;

  @IsOptional()
  @IsString({ message: 'Las notas no son válidas' })
  notes?: string;
}
