import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Wrapper de PrismaClient como provider de Nest.
 *
 * IMPORTANTE: en desarrollo, si la base de datos no está disponible (por
 * ejemplo, no se ha aprovisionado aún Supabase), la aplicación NO debe
 * reventar al arrancar. `onModuleInit` intenta conectar y, si falla,
 * únicamente registra un warning — la app sigue arriba y las rutas que
 * necesiten la base de datos fallarán de forma controlada en tiempo de
 * ejecución (a través del filtro global de excepciones).
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.logger.log('Conexión a la base de datos establecida correctamente.');
    } catch (error) {
      this.logger.warn(
        'No se pudo conectar a la base de datos. La API continúa arrancando; las ' +
          'operaciones que dependan de Prisma fallarán hasta que DATABASE_URL apunte a ' +
          'una base de datos disponible.',
      );
      this.logger.debug(error instanceof Error ? error.stack : String(error));
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
