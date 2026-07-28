import { IsISO8601, Matches } from 'class-validator';
import { PERIOD_REGEX } from './period.constants';

/** POST /api/payments/generate-bulk — [AGENCY_ADMIN] cobros masivos del período dado. */
export class GenerateBulkPaymentDto {
  @Matches(PERIOD_REGEX, { message: 'El período debe tener el formato YYYY-MM' })
  period!: string;

  @IsISO8601({}, { message: 'La fecha de vencimiento no es válida' })
  dueDate!: string;
}
