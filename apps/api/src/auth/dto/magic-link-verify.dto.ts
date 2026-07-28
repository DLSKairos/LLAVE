import { IsString, MinLength } from 'class-validator';

export class MagicLinkVerifyDto {
  @IsString()
  @MinLength(1, { message: 'El enlace de acceso no es válido' })
  token!: string;
}
