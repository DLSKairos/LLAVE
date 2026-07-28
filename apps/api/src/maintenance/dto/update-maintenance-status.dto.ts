import { MaintenanceStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

/** Body de `PATCH /api/maintenance/:id/status` (sección 7). */
export class UpdateMaintenanceStatusDto {
  @IsEnum(MaintenanceStatus, { message: 'El estado no es válido' })
  status!: MaintenanceStatus;

  @IsOptional()
  @IsString({ message: 'La nota no es válida' })
  @MaxLength(500, { message: 'La nota no puede superar los 500 caracteres' })
  note?: string;
}
