/**
 * Helpers de fecha en UTC usados por `NotificationsCronService` (Bloque 8)
 * para calcular ventanas de "un día calendario" (recordatorios de pago,
 * vencimiento de contratos) e idempotencia diaria de notificaciones, sin
 * depender de la zona horaria del proceso donde corre la API — las fechas
 * de negocio (`dueDate`, `endDate`) se guardan como medianoche UTC al crearse
 * a partir de un string `YYYY-MM-DD` (`new Date(dto.dueDate)`).
 */

/** Medianoche UTC del día de `date` (hora/minutos/segundos en cero). */
export function startOfUtcDay(date: Date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** `date` desplazada `days` días calendario (puede ser negativo). No muta `date`. */
export function addUtcDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

/**
 * Medianoche UTC del primer día del mes de `date` (Bloque 11: idempotencia
 * mensual de `NotificationsCronService.runMonthlyIpcAlerts`, mismo patrón que
 * `startOfUtcDay` para la idempotencia diaria).
 */
export function startOfUtcMonth(date: Date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

/**
 * Período `YYYY-MM` (UTC) al que pertenece `date` (Bloque 13: `AgencyService`
 * usa esto para calcular "el mes actual" de los KPIs del dashboard, con el
 * mismo formato que `Payment.period`, validado en escritura por
 * `PERIOD_REGEX`).
 */
export function currentPeriod(date: Date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Período `YYYY-MM` desplazado `months` meses calendario (puede ser
 * negativo). Usado por `AgencyService` para calcular el rango por defecto
 * (últimos 6 meses) del reporte de ingresos.
 */
export function shiftPeriod(period: string, months: number): string {
  const [year, month] = period.split('-').map(Number);
  return currentPeriod(new Date(Date.UTC(year, month - 1 + months, 1)));
}

/**
 * Lista ascendente de períodos `YYYY-MM` entre `from` y `to`, ambos
 * inclusive. La comparación de strings funciona porque `YYYY-MM` es de
 * ancho fijo (orden lexicográfico == orden cronológico). Si `to` es
 * anterior a `from` devuelve un arreglo vacío. El tope de 240 iteraciones
 * (20 años) evita un loop infinito ante una entrada corrupta.
 */
export function periodsBetween(from: string, to: string): string[] {
  const periods: string[] = [];
  let cursor = from;

  for (let i = 0; i < 240 && cursor <= to; i += 1) {
    periods.push(cursor);
    cursor = shiftPeriod(cursor, 1);
  }

  return periods;
}
