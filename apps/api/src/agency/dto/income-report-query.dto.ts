import { IsIn, IsOptional, Matches } from 'class-validator';
import { PERIOD_REGEX } from '../../payments/dto/period.constants';

/** GET /api/agency/reports/income — rango de períodos, ambos opcionales (default: últimos 6 meses). */
export class IncomeReportQueryDto {
  @IsOptional()
  @Matches(PERIOD_REGEX, { message: 'El período "from" debe tener el formato YYYY-MM' })
  from?: string;

  @IsOptional()
  @Matches(PERIOD_REGEX, { message: 'El período "to" debe tener el formato YYYY-MM' })
  to?: string;

  @IsOptional()
  @IsIn(['csv'], { message: 'El formato solicitado no es válido' })
  format?: 'csv';
}
