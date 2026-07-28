import { IsOptional, IsString, IsUrl, MinLength } from 'class-validator';

export class UpdateAgencyDto {
  @IsOptional()
  @IsString({ message: 'Ingresa el nombre de la inmobiliaria' })
  @MinLength(2, { message: 'Ingresa el nombre de la inmobiliaria' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'El NIT no es válido' })
  nit?: string;

  @IsOptional()
  @IsUrl({}, { message: 'La URL del logo no es válida' })
  logoUrl?: string;

  @IsOptional()
  @IsString({ message: 'El teléfono no es válido' })
  phone?: string;

  @IsOptional()
  @IsString({ message: 'La dirección no es válida' })
  address?: string;
}
