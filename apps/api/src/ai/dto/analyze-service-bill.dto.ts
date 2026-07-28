import { IsIn, IsString, MinLength } from 'class-validator';

/** Tipos MIME de imagen aceptados por el bloque de imagen de la API de Anthropic (sección 9.3). */
export const ANALYZE_SERVICE_BILL_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

/**
 * Body de `POST /api/ai/analyze-service-bill`. Mismos datos que
 * `ServiceBillsService.create` le pasa a `AiService` directamente (inyección
 * de servicio) — este DTO existe para permitir también un análisis
 * standalone desde el endpoint del módulo `ai` (sección 7/9.3, Bloque 9).
 */
export class AnalyzeServiceBillDto {
  @IsString({ message: 'La imagen en base64 es requerida' })
  @MinLength(1, { message: 'La imagen en base64 es requerida' })
  imageBase64!: string;

  @IsIn(ANALYZE_SERVICE_BILL_ALLOWED_MIME_TYPES, {
    message: 'El tipo de imagen debe ser JPEG, PNG, WEBP o GIF',
  })
  mimeType!: (typeof ANALYZE_SERVICE_BILL_ALLOWED_MIME_TYPES)[number];
}
