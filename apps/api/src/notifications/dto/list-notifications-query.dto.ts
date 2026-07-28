import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * GET /api/notifications — filtro read/unread (sección 7) + paginación.
 * `read` se declara como string ('true'/'false') en lugar de `@IsBoolean`
 * porque llega como query param (siempre string) y se compara literalmente
 * en `NotificationsService.findMany`, evitando ambigüedades de conversión
 * implícita de class-transformer sobre valores de query string.
 */
export class ListNotificationsQueryDto {
  @IsOptional()
  @IsIn(['true', 'false'], { message: 'El filtro "read" debe ser "true" o "false"' })
  read?: string;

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
