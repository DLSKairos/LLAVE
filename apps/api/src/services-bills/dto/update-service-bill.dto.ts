import { ServiceType } from '@prisma/client';
import { IsEnum, IsISO8601, IsInt, IsOptional, Matches, Min } from 'class-validator';
import { PERIOD_REGEX } from '../../payments/dto/period.constants';

/**
 * PATCH /api/service-bills/:id — corrige los datos extraídos por la IA (o
 * capturados manualmente). Todos los campos son opcionales; `billingPeriod`
 * usa el mismo formato `YYYY-MM` que `Payment.period` (sección 5, campo
 * `String` libre — se reutiliza el formato por consistencia, no un
 * requisito explícito de la sección 9.3).
 */
export class UpdateServiceBillDto {
  @IsOptional()
  @IsInt({ message: 'El monto total debe ser un número entero de pesos colombianos' })
  @Min(1, { message: 'El monto total debe ser mayor a cero' })
  totalAmount?: number;

  @IsOptional()
  @IsISO8601({}, { message: 'La fecha de vencimiento no es válida' })
  dueDate?: string;

  @IsOptional()
  @Matches(PERIOD_REGEX, { message: 'El período de facturación debe tener el formato YYYY-MM' })
  billingPeriod?: string;

  @IsOptional()
  @IsEnum(ServiceType, { message: 'El tipo de servicio no es válido' })
  serviceType?: ServiceType;
}
