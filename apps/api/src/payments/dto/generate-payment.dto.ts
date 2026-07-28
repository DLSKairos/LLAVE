import { IsISO8601, IsNotEmpty, IsString, Matches } from 'class-validator';
import { PERIOD_REGEX } from './period.constants';

/** POST /api/payments/generate — [LANDLORD, AGENCY_ADMIN, AGENT] cobro mensual manual. */
export class GeneratePaymentDto {
  @IsString({ message: 'El contrato es requerido' })
  @IsNotEmpty({ message: 'El contrato es requerido' })
  contractId!: string;

  @Matches(PERIOD_REGEX, { message: 'El período debe tener el formato YYYY-MM' })
  period!: string;

  @IsISO8601({}, { message: 'La fecha de vencimiento no es válida' })
  dueDate!: string;
}
