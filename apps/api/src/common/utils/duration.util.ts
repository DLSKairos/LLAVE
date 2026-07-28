/**
 * Convierte una duración expresada como "15m", "7d", "1h" o "30s" a
 * milisegundos. Se usa para calcular `expiresAt` de tokens persistidos en
 * base de datos (RefreshToken) a partir de las variables de entorno
 * JWT_EXPIRES_IN / JWT_REFRESH_EXPIRES_IN.
 */
export function msFromDuration(duration: string): number {
  const match = /^(\d+)\s*(ms|s|m|h|d)$/i.exec(duration.trim());

  if (!match) {
    throw new Error(`Formato de duración inválido: "${duration}"`);
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();

  const unitToMs: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return value * unitToMs[unit];
}

/**
 * Igual que `msFromDuration` pero en segundos, útil para la opción
 * `expiresIn` de `jsonwebtoken`/`@nestjs/jwt`, que espera un número de
 * segundos (o un tipo de plantilla literal restringido que no acepta un
 * `string` genérico proveniente de variables de entorno).
 */
export function secondsFromDuration(duration: string): number {
  return Math.floor(msFromDuration(duration) / 1000);
}
