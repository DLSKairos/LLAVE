import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

/** Body de `POST /api/reviews` (sección 7, Bloque 12). */
export class CreateReviewDto {
  @IsString({ message: 'El contrato es requerido' })
  @MinLength(1, { message: 'El contrato es requerido' })
  contractId!: string;

  @IsInt({ message: 'La calificación de pago debe ser un número entero' })
  @Min(1, { message: 'La calificación de pago debe ser entre 1 y 5' })
  @Max(5, { message: 'La calificación de pago debe ser entre 1 y 5' })
  paymentScore!: number;

  @IsInt({ message: 'La calificación de cuidado del inmueble debe ser un número entero' })
  @Min(1, { message: 'La calificación de cuidado del inmueble debe ser entre 1 y 5' })
  @Max(5, { message: 'La calificación de cuidado del inmueble debe ser entre 1 y 5' })
  careScore!: number;

  @IsInt({ message: 'La calificación de comunicación debe ser un número entero' })
  @Min(1, { message: 'La calificación de comunicación debe ser entre 1 y 5' })
  @Max(5, { message: 'La calificación de comunicación debe ser entre 1 y 5' })
  communicationScore!: number;

  @IsOptional()
  @IsString({ message: 'El comentario debe ser texto' })
  @MaxLength(1000, { message: 'El comentario no puede superar los 1000 caracteres' })
  comment?: string;
}
