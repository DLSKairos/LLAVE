import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Módulo global de Prisma: se importa una sola vez en AppModule y
 * PrismaService queda disponible en toda la aplicación sin necesidad de
 * volver a importarlo en cada módulo de recurso.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
