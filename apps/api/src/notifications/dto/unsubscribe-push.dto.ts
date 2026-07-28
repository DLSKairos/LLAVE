import { IsNotEmpty, IsString } from 'class-validator';

/** DELETE /api/notifications/push/unsubscribe — sección 7. */
export class UnsubscribePushDto {
  @IsString({ message: 'El endpoint es requerido' })
  @IsNotEmpty({ message: 'El endpoint es requerido' })
  endpoint!: string;
}
