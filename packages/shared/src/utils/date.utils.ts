import { LOCALE_CO } from '../constants/app.constants';

/**
 * Criterio de zona horaria de este archivo (bug conocido corregido: en zonas
 * negativas como Colombia, UTC-5, una fecha "pura" guardada como medianoche
 * UTC se veía un día antes al formatearla en hora local del navegador):
 *
 *  - Fechas PURAS sin componente horario relevante (`dueDate`, `startDate`,
 *    `endDate`, `billingPeriod`/`period`, y cualquier otra que el dominio
 *    trate como un día calendario, no un instante) siempre se formatean con
 *    `timeZone: 'UTC'` — el valor se lee y se muestra tal cual se guardó,
 *    sin desplazamiento por la zona horaria del cliente. `formatDateLong`,
 *    `formatDateShort` y `formatPeriod` (más abajo) aplican este criterio.
 *  - TIMESTAMPS reales, donde el instante exacto sí importa (`createdAt` de
 *    notificaciones/timeline, firmas, cualquier "hace N minutos/horas"), se
 *    formatean en la hora local del cliente — por eso `formatRelativeTime`
 *    NO fija `timeZone` (usa la zona horaria del entorno de ejecución).
 */
const PURE_DATE_TIME_ZONE = 'UTC';

/**
 * Formatea una fecha en formato largo en español colombiano.
 * @example formatDateLong(new Date('2026-07-06')) // "6 de julio de 2026"
 */
export function formatDateLong(date: Date | string): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(LOCALE_CO, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: PURE_DATE_TIME_ZONE,
  }).format(parsed);
}

/**
 * Formatea una fecha en formato corto `dd/mm/aaaa`.
 * @example formatDateShort(new Date('2026-07-06')) // "06/07/2026"
 */
export function formatDateShort(date: Date | string): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(LOCALE_CO, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: PURE_DATE_TIME_ZONE,
  }).format(parsed);
}

/**
 * Devuelve el número de días entre hoy y una fecha futura (positivo) o
 * pasada (negativo).
 */
export function daysUntil(date: Date | string): number {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  const diff =
    Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()) -
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round(diff / msPerDay);
}

/**
 * Formatea una fecha pasada (o futura) como tiempo relativo en español
 * colombiano, p.ej. "hace 2 días", "hace 3 horas". Usado en la línea de
 * tiempo del inmueble (sección 8.2).
 */
export function formatRelativeTime(date: Date | string): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  const diffSeconds = Math.round((parsed.getTime() - Date.now()) / 1000);

  const UNITS: Array<{ unit: Intl.RelativeTimeFormatUnit; seconds: number }> = [
    { unit: 'year', seconds: 31536000 },
    { unit: 'month', seconds: 2592000 },
    { unit: 'week', seconds: 604800 },
    { unit: 'day', seconds: 86400 },
    { unit: 'hour', seconds: 3600 },
    { unit: 'minute', seconds: 60 },
  ];

  const formatter = new Intl.RelativeTimeFormat(LOCALE_CO, { numeric: 'auto' });

  const matchedUnit = UNITS.find(({ seconds }) => Math.abs(diffSeconds) >= seconds);
  if (!matchedUnit) {
    return formatter.format(diffSeconds, 'second');
  }

  return formatter.format(Math.round(diffSeconds / matchedUnit.seconds), matchedUnit.unit);
}

/**
 * Número de meses completos transcurridos entre dos fechas (redondeado hacia
 * abajo, mínimo 0). Usado para mostrar "meses transcurridos" en la
 * comparación de depreciación del inventario (sección 9.3, Bloque 6).
 */
export function monthsBetween(start: Date | string, end: Date | string): number {
  const startDate = typeof start === 'string' ? new Date(start) : start;
  const endDate = typeof end === 'string' ? new Date(end) : end;

  let months =
    (endDate.getFullYear() - startDate.getFullYear()) * 12 +
    (endDate.getMonth() - startDate.getMonth());

  if (endDate.getDate() < startDate.getDate()) {
    months -= 1;
  }

  return Math.max(months, 0);
}

/**
 * Formatea un período de facturación `YYYY-MM` a texto legible.
 * @example formatPeriod('2026-07') // "julio de 2026"
 *
 * Defensivo ante períodos que no cumplan `YYYY-MM`: `Payment.period` y
 * `ServiceBill.billingPeriod` (columna oficial) siempre lo cumplen —
 * validado por `PERIOD_REGEX` tanto en cada escritura manual como al copiar
 * la sugerencia de la IA (sección 9.3, `ServiceBillsService.create`, que solo
 * copia `aiPeriod` a `billingPeriod` si calza el formato) — pero se deja este
 * chequeo como defensa adicional: si alguna vez llega algo que no calce, se
 * devuelve el texto crudo en vez de lanzar un `RangeError` de
 * `Intl.DateTimeFormat`.
 */
export function formatPeriod(period: string): string {
  const [year, month] = period.split('-').map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return period;
  }

  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat(LOCALE_CO, {
    month: 'long',
    year: 'numeric',
    timeZone: PURE_DATE_TIME_ZONE,
  }).format(date);
}
