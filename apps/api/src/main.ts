import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AppConfig } from './config/configuration';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService<AppConfig, true>);

  const port = configService.get('port', { infer: true });
  const corsOrigin = configService.get('corsOrigin', { infer: true });

  app.setGlobalPrefix('api');

  // Fix de seguridad: cabeceras HTTP defensivas (helmet) en toda la app.
  // `crossOriginResourcePolicy` se relaja a `cross-origin` porque la API
  // sirve PDFs/fotos en `/api/uploads/*` (modo desarrollo, ver
  // `LocalUploadsController`) que el frontend (otro origen, `CORS_ORIGIN`)
  // carga directo vía <img>/<a> — el valor por defecto de helmet
  // (`same-origin`) los bloquearía en el navegador aunque CORS los permita.
  // El resto de cabeceras (incluida la CSP por defecto) queda activo: esta
  // API no sirve HTML propio, así que no hay riesgo de romper nada con ella.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.listen(port);
  logger.log(`LLAVE API corriendo en http://localhost:${port}/api`);
}

bootstrap().catch((error: unknown) => {
  const logger = new Logger('Bootstrap');
  logger.error(
    'Error fatal al iniciar la aplicación',
    error instanceof Error ? error.stack : String(error),
  );
  process.exit(1);
});
