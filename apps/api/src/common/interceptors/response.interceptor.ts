import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message: string;
}

/**
 * Envuelve toda respuesta exitosa del API en el formato estándar
 * (sección 3 del documento maestro):
 * { "success": true, "data": {}, "message": "ok" }
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiSuccessResponse<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiSuccessResponse<T>> {
    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        data,
        message: 'ok',
      })),
    );
  }
}
