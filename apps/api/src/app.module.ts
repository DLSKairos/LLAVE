import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AgencyModule } from './agency/agency.module';
import { AiModule } from './ai/ai.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import configuration from './config/configuration';
import { ContractsModule } from './contracts/contracts.module';
import { InventoryModule } from './inventory/inventory.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PaymentsModule } from './payments/payments.module';
import { PrismaModule } from './prisma/prisma.module';
import { PropertiesModule } from './properties/properties.module';
import { ReviewsModule } from './reviews/reviews.module';
import { ServiceBillsModule } from './services-bills/services-bills.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: '.env',
    }),
    // Habilita @Cron() en toda la app — usado por NotificationsCronService (Bloque 8).
    ScheduleModule.forRoot(),
    // Fix de seguridad (rate limiting): límite global razonable de 100
    // peticiones/60s por IP. Endpoints sensibles de auth (login, register,
    // magic-link/request, forgot/reset-password) sobreescriben este límite
    // con uno más estricto vía @Throttle en `AuthController`.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    AgencyModule,
    PropertiesModule,
    AiModule,
    ContractsModule,
    InventoryModule,
    PaymentsModule,
    NotificationsModule,
    ServiceBillsModule,
    MaintenanceModule,
    ReviewsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Guards globales, en orden de ejecución (Nest los evalúa en el orden
    // en que se proveen): ThrottlerGuard va PRIMERO y se aplica a TODAS las
    // rutas, incluidas las públicas (@Public()) — el rate limiting no
    // depende de autenticación. Luego JwtAuthGuard protege todas las rutas
    // por defecto, salvo las marcadas con @Public(). RolesGuard exige los
    // roles declarados con @Roles() cuando existan.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
