import { Module } from '@nestjs/common';
import { IpcModule } from '../ipc/ipc.module';
import { TimelineModule } from '../timeline/timeline.module';
import { MailModule } from './mail/mail.module';
import { NotificationsCronService } from './notifications-cron.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { WebPushService } from './push/web-push.service';

/**
 * Módulo de notificaciones (Bloque 8): push + email + centro de
 * notificaciones + cron de alertas. Se importa desde `ContractsModule` y
 * `PaymentsModule` para que esos servicios puedan llamar a
 * `NotificationsService.notify()` (ver la documentación de la clase).
 *
 * `IpcModule` (Bloque 11) se importa aquí para que `NotificationsCronService`
 * pueda calcular el IPC del cron mensual (`runMonthlyIpcAlerts`) sin crear un
 * ciclo con `ContractsModule` — ver el comentario de `IpcModule`.
 */
@Module({
  imports: [IpcModule, MailModule, TimelineModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsCronService, WebPushService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
