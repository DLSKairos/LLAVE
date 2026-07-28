import { UserRole } from '@prisma/client';
import { IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { SELF_REGISTERABLE_ROLES } from '../../common/constants/auth.constants';

export class RegisterDto {
  @IsString({ message: 'Ingresa tu nombre completo' })
  @MinLength(2, { message: 'Ingresa tu nombre completo' })
  name!: string;

  @IsEmail({}, { message: 'Ingresa un correo electrónico válido' })
  email!: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener mínimo 8 caracteres' })
  password!: string;

  @IsOptional()
  @IsString({ message: 'El teléfono no es válido' })
  phone?: string;

  @IsIn(SELF_REGISTERABLE_ROLES, {
    message: 'Solo puedes registrarte como arrendador o inmobiliaria',
  })
  role!: UserRole;
}
