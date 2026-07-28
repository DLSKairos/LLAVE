import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Notification, PushSubscription } from '@prisma/client';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AppConfig } from '../config/configuration';
import { ListNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { SubscribePushDto } from './dto/subscribe-push.dto';
import { UnsubscribePushDto } from './dto/unsubscribe-push.dto';
import { MarkOverdueResult, NotificationsCronService } from './notifications-cron.service';
import { PaginatedNotifications, NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly cronService: NotificationsCronService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  @Get()
  async findMany(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListNotificationsQueryDto,
  ): Promise<PaginatedNotifications> {
    return this.notificationsService.findMany(user.id, query);
  }

  @HttpCode(HttpStatus.OK)
  @Patch(':id/read')
  async markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<Notification> {
    return this.notificationsService.markRead(user.id, id);
  }

  @HttpCode(HttpStatus.OK)
  @Patch('read-all')
  async markAllRead(@CurrentUser() user: AuthenticatedUser): Promise<{ updated: number }> {
    return this.notificationsService.markAllRead(user.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('push/subscribe')
  async subscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubscribePushDto,
  ): Promise<PushSubscription> {
    return this.notificationsService.subscribe(user.id, dto);
  }

  @HttpCode(HttpStatus.OK)
  @Delete('push/unsubscribe')
  async unsubscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UnsubscribePushDto,
  ): Promise<{ removed: number }> {
    return this.notificationsService.unsubscribe(user.id, dto);
  }

  /**
   * GET /api/notifications/push/vapid-public-key — pública (sección 9.5):
   * no es un secreto (es la llave que el navegador usa como
   * `applicationServerKey` de `pushManager.subscribe`), así que no requiere
   * autenticación.
   */
  @Public()
  @Get('push/vapid-public-key')
  getVapidPublicKey(): { publicKey: string } {
    return this.notificationsService.getVapidPublicKey();
  }

  /**
   * POST /api/notifications/cron/run-daily-alerts — endpoint TEMPORAL para
   * verificación end-to-end del Bloque 8 sin esperar el reloj del cron
   * (`@Cron('0 8 * * *')`). Deshabilitado fuera de `development`/`test`
   * (NODE_ENV) devolviendo 403 — el cron real (`NotificationsCronService`)
   * sigue corriendo solo. Cualquier usuario autenticado puede dispararlo:
   * es una operación global e idempotente (no depende ni expone datos del
   * requester), pensada exclusivamente para QA/staging.
   */
  @HttpCode(HttpStatus.OK)
  @Post('cron/run-daily-alerts')
  async runDailyAlerts(): Promise<{ ran: boolean }> {
    this.assertNonProduction();
    await this.cronService.runDailyAlerts();
    return { ran: true };
  }

  /** POST /api/notifications/cron/mark-overdue-payments — ver `runDailyAlerts`. */
  @HttpCode(HttpStatus.OK)
  @Post('cron/mark-overdue-payments')
  async markOverduePayments(): Promise<MarkOverdueResult> {
    this.assertNonProduction();
    return this.cronService.markOverduePayments();
  }

  /**
   * POST /api/notifications/cron/run-monthly-ipc-alerts — endpoint TEMPORAL
   * (Bloque 11) para verificar `NotificationsCronService.runMonthlyIpcAlerts`
   * sin esperar el primer día del mes. Mismo criterio que `runDailyAlerts`:
   * deshabilitado fuera de development/test.
   */
  @HttpCode(HttpStatus.OK)
  @Post('cron/run-monthly-ipc-alerts')
  async runMonthlyIpcAlerts(): Promise<{ ran: boolean }> {
    this.assertNonProduction();
    await this.cronService.runMonthlyIpcAlerts();
    return { ran: true };
  }

  private assertNonProduction(): void {
    if (this.configService.get('nodeEnv', { infer: true }) === 'production') {
      throw new ForbiddenException('Este endpoint solo está disponible fuera de producción');
    }
  }
}
