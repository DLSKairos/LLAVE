import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

interface ApiErrorResponse {
  success: false;
  error: string;
  statusCode: number;
}

/**
 * Fix de seguridad (auditoría "fuga de mensajes internos en errores 500"):
 * mensaje genérico devuelto al cliente para cualquier error no controlado
 * (statusCode >= 500). El detalle real siempre se sigue registrando en el
 * log interno (`logger.error`, ver `catch`) — nunca se pierde para
 * diagnóstico, solo se deja de exponer al cliente.
 */
const GENERIC_SERVER_ERROR_MESSAGE = 'Ha ocurrido un error inesperado. Intenta de nuevo más tarde.';

/**
 * Mapeo centralizado de `Prisma.PrismaClientKnownRequestError` (fix de
 * seguridad: antes estos errores caían en el genérico "Ha ocurrido un error
 * inesperado" con el mensaje crudo de Prisma expuesto — que suele incluir
 * nombres de tabla/columna). Cada entrada define el `HttpStatus` y el
 * mensaje en español a devolver; los códigos no listados aquí caen en el
 * 500 genérico de `GENERIC_SERVER_ERROR_MESSAGE`.
 */
const PRISMA_ERROR_MAP: Record<string, { statusCode: HttpStatus; message: string }> = {
  P2002: { statusCode: HttpStatus.CONFLICT, message: 'Ya existe un registro con esos datos' },
  P2025: { statusCode: HttpStatus.NOT_FOUND, message: 'Recurso no encontrado' },
  P2003: {
    statusCode: HttpStatus.CONFLICT,
    message: 'No se puede completar por una relación existente',
  },
  P2034: {
    statusCode: HttpStatus.CONFLICT,
    message: 'Conflicto de concurrencia, intenta de nuevo',
  },
};

/**
 * Filtro global de excepciones. Convierte cualquier error lanzado en la
 * aplicación (HttpException, error de Prisma o error inesperado) al formato
 * estándar (sección 3 del documento maestro):
 * { "success": false, "error": "mensaje", "statusCode": 400 }
 *
 * Nota: esto es la red de seguridad general — los try/catch específicos que
 * ya existen en `properties.service.ts`/`payments.service.ts` para casos de
 * negocio puntuales (p.ej. `P2034` dentro de una transacción concreta) se
 * mantienen intactos y siguen teniendo prioridad, porque atrapan el error
 * antes de que llegue aquí.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const { statusCode, message } = this.resolveResponse(exception);

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const internalMessage = this.extractInternalMessage(exception);
      this.logger.error(internalMessage, exception instanceof Error ? exception.stack : undefined);
    }

    const body: ApiErrorResponse = {
      success: false,
      error: message,
      statusCode,
    };

    response.status(statusCode).json(body);
  }

  /**
   * Resuelve el (statusCode, mensaje) a devolver AL CLIENTE. Para
   * `HttpException` se conserva el mensaje tal cual (ya es intencional y
   * seguro). Para `PrismaClientKnownRequestError` se usa `PRISMA_ERROR_MAP`.
   * Para cualquier otro error (statusCode >= 500), se devuelve SIEMPRE
   * `GENERIC_SERVER_ERROR_MESSAGE` — nunca `exception.message` crudo, que
   * podría filtrar nombres de tabla/columna/SQL u otros detalles internos.
   */
  private resolveResponse(exception: unknown): { statusCode: HttpStatus; message: string } {
    if (exception instanceof HttpException) {
      return {
        statusCode: exception.getStatus(),
        message: this.extractHttpExceptionMessage(exception),
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const mapped = PRISMA_ERROR_MAP[exception.code];
      if (mapped) {
        return mapped;
      }
    }

    return { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: GENERIC_SERVER_ERROR_MESSAGE };
  }

  private extractHttpExceptionMessage(exception: HttpException): string {
    const response = exception.getResponse();
    if (typeof response === 'string') {
      return response;
    }
    if (typeof response === 'object' && response !== null && 'message' in response) {
      const message = (response as { message: string | string[] }).message;
      return Array.isArray(message) ? message.join(', ') : message;
    }
    return exception.message;
  }

  /** Mensaje real (nunca expuesto al cliente en un 500) usado solo para el log interno. */
  private extractInternalMessage(exception: unknown): string {
    if (exception instanceof Error) {
      return exception.message;
    }
    return 'Ha ocurrido un error inesperado';
  }
}
