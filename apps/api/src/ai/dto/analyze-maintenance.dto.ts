import { Type } from 'class-transformer';
import { MaintenanceUrgency } from '@prisma/client';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsEnum,
  IsIn,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** Tipos MIME de imagen aceptados por el bloque de imagen de la API de Anthropic (sección 9.3). */
export const ANALYZE_MAINTENANCE_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

/** Máximo de fotos por reporte de mantenimiento (sección 7, Bloque 10). */
export const MAINTENANCE_MAX_PHOTOS = 5;

class MaintenanceImageDto {
  @IsString({ message: 'La imagen en base64 es requerida' })
  @MinLength(1, { message: 'La imagen en base64 es requerida' })
  base64!: string;

  @IsIn(ANALYZE_MAINTENANCE_ALLOWED_MIME_TYPES, {
    message: 'El tipo de imagen debe ser JPEG, PNG, WEBP o GIF',
  })
  mimeType!: (typeof ANALYZE_MAINTENANCE_ALLOWED_MIME_TYPES)[number];
}

/**
 * Body de `POST /api/ai/analyze-maintenance`. Mismos datos que
 * `MaintenanceService.create` le pasa a `AiService` directamente (inyección
 * de servicio) — este DTO existe para permitir también un análisis
 * standalone desde el endpoint del módulo `ai` (sección 7/9.3, Bloque 10).
 */
export class AnalyzeMaintenanceDto {
  @IsString({ message: 'La descripción del problema es requerida' })
  @MinLength(10, { message: 'Describe el problema con al menos 10 caracteres' })
  description!: string;

  @ValidateNested({ each: true })
  @Type(() => MaintenanceImageDto)
  @ArrayMinSize(1, { message: 'Debes incluir al menos una foto' })
  @ArrayMaxSize(MAINTENANCE_MAX_PHOTOS, {
    message: `Puedes incluir máximo ${MAINTENANCE_MAX_PHOTOS} fotos`,
  })
  images!: MaintenanceImageDto[];

  @IsEnum(MaintenanceUrgency, { message: 'Selecciona una urgencia válida' })
  urgencyReported!: MaintenanceUrgency;
}
