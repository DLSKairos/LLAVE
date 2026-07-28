import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, IsUrl, Matches, ValidateNested } from 'class-validator';

class PushKeysDto {
  @IsString({ message: 'La llave p256dh es requerida' })
  @IsNotEmpty({ message: 'La llave p256dh es requerida' })
  p256dh!: string;

  @IsString({ message: 'La llave auth es requerida' })
  @IsNotEmpty({ message: 'La llave auth es requerida' })
  auth!: string;
}

/**
 * Fix de seguridad (auditoría SSRF vía suscripción push): sin esta
 * restricción, un usuario podría registrar un `endpoint` apuntando a la red
 * interna o al servicio de metadata de la nube (p.ej.
 * `http://169.254.169.254/...`), y el backend haría la petición HTTP a ese
 * destino al enviar la notificación (`web-push.service.ts`). Se exige HTTPS
 * y se restringe el host a los proveedores push conocidos de los navegadores
 * soportados (Chrome/Edge/Android → FCM, Firefox → Mozilla, Safari/iOS →
 * Apple, versiones antiguas de Edge → Windows Notification Services).
 */
const ALLOWED_PUSH_ENDPOINT_HOSTS_REGEX =
  /^https:\/\/(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9-]+\.push\.apple\.com)\//i;

/**
 * POST /api/notifications/push/subscribe — cuerpo enviado por el
 * `PushSubscription` del Service Worker del navegador (sección 9.5).
 */
export class SubscribePushDto {
  @IsString({ message: 'El endpoint es requerido' })
  @IsNotEmpty({ message: 'El endpoint es requerido' })
  @IsUrl(
    { protocols: ['https'], require_protocol: true },
    { message: 'El endpoint de la suscripción push debe ser una URL HTTPS válida' },
  )
  @Matches(ALLOWED_PUSH_ENDPOINT_HOSTS_REGEX, {
    message: 'El endpoint de la suscripción push no pertenece a un proveedor push reconocido',
  })
  endpoint!: string;

  @ValidateNested()
  @Type(() => PushKeysDto)
  keys!: PushKeysDto;
}
