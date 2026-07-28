import { Type } from 'class-transformer';
import { MaintenanceStatus, MaintenanceUrgency } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * Filtros compartidos por `GET /api/maintenance/property/:propertyId` y
 * `GET /api/maintenance` (sección 7, extensión de la sección 8 — ver
 * `MaintenanceController`). `urgency` filtra por la urgencia "efectiva"
 * del reporte (`aiUrgencyAdjusted ?? urgencyReported`), resuelta en
 * `MaintenanceService`.
 */
export class ListMaintenanceQueryDto {
  @IsOptional()
  @IsEnum(MaintenanceUrgency, { message: 'La urgencia no es válida' })
  urgency?: MaintenanceUrgency;

  @IsOptional()
  @IsEnum(MaintenanceStatus, { message: 'El estado no es válido' })
  status?: MaintenanceStatus;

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
