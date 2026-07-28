import { IsEmail } from 'class-validator';

export class MagicLinkRequestDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  email!: string;
}
