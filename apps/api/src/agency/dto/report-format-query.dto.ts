import { IsIn, IsOptional } from 'class-validator';

/**
 * Query común a todos los reportes de `GET /api/agency/reports/*`
 * (sección 10, Bloque 13). `format=csv` hace que el controlador devuelva
 * `text/csv` con `Content-Disposition: attachment` en vez del JSON envuelto
 * por `ResponseInterceptor`.
 */
export class ReportFormatQueryDto {
  @IsOptional()
  @IsIn(['csv'], { message: 'El formato solicitado no es válido' })
  format?: 'csv';
}
