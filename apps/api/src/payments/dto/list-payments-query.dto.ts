import { Type } from 'class-transformer';
import { PaymentStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { PERIOD_REGEX } from './period.constants';

/** GET /api/payments — filtros por contrato, estado y período, paginado. */
export class ListPaymentsQueryDto {
  @IsOptional()
  @IsString({ message: 'El contrato indicado no es válido' })
  contractId?: string;

  @IsOptional()
  @IsEnum(PaymentStatus, { message: 'El estado de pago no es válido' })
  status?: PaymentStatus;

  @IsOptional()
  @Matches(PERIOD_REGEX, { message: 'El período debe tener el formato YYYY-MM' })
  period?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La página debe ser un número entero' })
  @Min(1, { message: 'La página debe ser mayor o igual a 1' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El límite debe ser un número entero' })
  @Min(1, { message: 'El límite debe ser mayor o igual a 1' })
  @Max(100, { message: 'El límite no puede ser mayor a 100' })
  limit?: number;
}
