import { IsOptional, IsString, IsUrl, MinLength } from 'class-validator';

export class UpdateMeDto {
  @IsOptional()
  @IsString({ message: 'Ingresa tu nombre completo' })
  @MinLength(2, { message: 'Ingresa tu nombre completo' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'El teléfono no es válido' })
  phone?: string;

  @IsOptional()
  @IsUrl({}, { message: 'La URL de la foto de perfil no es válida' })
  avatarUrl?: string;
}
