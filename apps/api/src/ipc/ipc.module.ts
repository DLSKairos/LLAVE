import { Module } from '@nestjs/common';
import { IpcService } from './ipc.service';

/**
 * Módulo standalone del IPC (Bloque 11): sin dependencias de `Prisma` ni de
 * otros módulos de dominio, para que tanto `ContractsModule` (`renew`) como
 * `NotificationsModule` (`NotificationsCronService`, cron mensual) puedan
 * importarlo sin crear un ciclo de módulos (`ContractsModule` ya importa
 * `NotificationsModule`).
 */
@Module({
  providers: [IpcService],
  exports: [IpcService],
})
export class IpcModule {}
