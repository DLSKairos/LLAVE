import { CURRENCY_CODE, LOCALE_CO } from '../constants/app.constants';

/**
 * Formatea un valor entero en pesos colombianos con separador de miles con
 * punto, sin decimales, seguido del sufijo `COP`.
 *
 * @example formatCurrency(1250000) // "1.250.000 COP"
 */
export function formatCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat(LOCALE_CO, {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(Math.round(amount));

  return `${formatted} ${CURRENCY_CODE}`;
}

/**
 * Igual que `formatCurrency` pero sin el sufijo de moneda.
 * @example formatNumberCO(1250000) // "1.250.000"
 */
export function formatNumberCO(amount: number): string {
  return new Intl.NumberFormat(LOCALE_CO, {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(Math.round(amount));
}
