/**
 * Serialización CSV mínima, sin dependencias externas (sección 10, Bloque
 * 13: "CSV generado a mano"). Usada por los endpoints de exportación de
 * `GET /api/agency/reports/*?format=csv`. Separador coma, terminador de
 * línea `\r\n` (RFC 4180). Los volúmenes de estos reportes (una sola
 * agencia) son pequeños, por lo que construir todo el string en memoria es
 * válido — no se necesita streaming.
 */

/** Construye un CSV a partir de encabezados y filas. Escapa comillas, comas y saltos de línea. */
export function toCsv(headers: string[], rows: Array<Array<string | number>>): string {
  return [headers, ...rows].map((row) => row.map(escapeCsvField).join(',')).join('\r\n');
}

/**
 * Fix de seguridad (CSV/formula injection): si el CSV se abre en Excel/
 * Google Sheets, una celda que empiece por `=`, `+`, `-`, `@`, tab o CR se
 * interpreta como fórmula, lo que permite ejecutar código o exfiltrar datos
 * (p.ej. `=HYPERLINK(...)`) si algún campo viene de input de usuario. Se
 * neutraliza anteponiendo un apóstrofo `'` — la hoja de cálculo lo muestra
 * como texto literal — ANTES de aplicar el escape RFC 4180 existente.
 *
 * Decisión documentada: los montos de estos reportes se generan siempre sin
 * signo negativo (ver `Payment`/`ServiceBill`, todos `Int` sin signo en la
 * práctica de negocio), así que prefijar cualquier valor que empiece por
 * `-` es seguro y no rompe ningún número negativo legítimo.
 */
const FORMULA_INJECTION_PREFIX_REGEX = /^[=+\-@\t\r]/;

function escapeCsvField(value: string | number): string {
  let stringValue = String(value);

  if (FORMULA_INJECTION_PREFIX_REGEX.test(stringValue)) {
    stringValue = `'${stringValue}`;
  }

  if (/[",\r\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
}
