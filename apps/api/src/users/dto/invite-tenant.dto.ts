import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class InviteTenantDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  email!: string;

  @IsOptional()
  @IsString({ message: 'El nombre no es válido' })
  @MinLength(2, { message: 'El nombre no es válido' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'El teléfono no es válido' })
  phone?: string;
}
