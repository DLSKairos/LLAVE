import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../config/configuration';

/** Fuente de la que se obtuvo el IPC vigente, ver `IpcService.getCurrentIpc`. */
export type IpcSource = 'DANE' | 'MANUAL' | 'UNAVAILABLE';

export interface CurrentIpc {
  /** Año calendario al que corresponde el porcentaje (Ley 820 de 2003: el año anterior al reajuste). */
  year: number;
  /**
   * `null` cuando no hay ninguna fuente configurada ni disponible — el
   * llamador (`ContractsService.renew`, `NotificationsCronService`) debe
   * tratarlo como "no se puede calcular automáticamente" y pedirle al
   * arrendador que configure el IPC manualmente o envíe un canon explícito.
   */
  percentage: number | null;
  source: IpcSource;
}

/** Timeout corto para no bloquear `renew()`/el cron si el servicio del DANE no responde. */
const DANE_FETCH_TIMEOUT_MS = 3000;

/**
 * Resuelve el IPC vigente para el reajuste anual de cánones de arrendamiento
 * (Bloque 11, sección 0: en Colombia, Ley 820 de 2003, el canon de vivienda
 * se reajusta hasta en el 100% del IPC del año calendario anterior).
 *
 * Orden de resolución de `getCurrentIpc()`:
 *  1. `IPC_DANE_URL` si está configurada: el DANE no publica un endpoint
 *     público estable con una forma simple y directa para este dato — esta
 *     URL está pensada para un servicio propio/proxy (o un mock en
 *     desarrollo) que la exponga. Formato esperado, documentado aquí porque
 *     no hay contrato oficial: `GET {IPC_DANE_URL}` → JSON
 *     `{ "year": number, "percentage": number }` (p. ej.
 *     `{ "year": 2025, "percentage": 5.2 }`). Se usa un timeout corto (3s,
 *     `AbortController`) y cualquier fallo (red, timeout, status != 2xx,
 *     forma inválida) se captura y registra en el logger sin propagar el
 *     error — cae al siguiente paso.
 *  2. Si el paso 1 falla o `IPC_DANE_URL` no está configurada: usa
 *     `IPC_RATE_PERCENT` + `IPC_YEAR` de las variables de entorno (valor
 *     manual configurable, ver `.env.example`).
 *  3. Si tampoco están configuradas (o el valor no es un número válido):
 *     devuelve `percentage: null` con `year` = año actual - 1. Es un
 *     "default seguro" documentado: nunca se inventa un porcentaje — se le
 *     avisa a quien llama que no hay datos para calcular el reajuste
 *     automáticamente, en vez de aplicar un valor arbitrario sobre el canon
 *     de un contrato real.
 */
@Injectable()
export class IpcService {
  private readonly logger = new Logger(IpcService.name);

  constructor(private readonly configService: ConfigService<AppConfig, true>) {}

  async getCurrentIpc(): Promise<CurrentIpc> {
    const { daneUrl, ratePercent, year } = this.configService.get('ipc', { infer: true });

    if (daneUrl) {
      const fromDane = await this.tryFetchFromDane(daneUrl);
      if (fromDane) {
        return fromDane;
      }
    }

    if (ratePercent !== null && year !== null) {
      return { year, percentage: ratePercent, source: 'MANUAL' };
    }

    const fallbackYear = new Date().getFullYear() - 1;
    this.logger.warn(
      'No hay ninguna fuente de IPC configurada (ni IPC_DANE_URL respondió, ni IPC_RATE_PERCENT/IPC_YEAR ' +
        'están definidas). Se devuelve percentage: null — el llamador debe pedirle al arrendador que ' +
        'configure el IPC manualmente antes de calcular un reajuste.',
    );
    return { year: fallbackYear, percentage: null, source: 'UNAVAILABLE' };
  }

  private async tryFetchFromDane(url: string): Promise<CurrentIpc | null> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), DANE_FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`El servicio del DANE respondió con estado ${response.status}`);
      }

      const body: unknown = await response.json();
      if (!this.isValidDaneResponse(body)) {
        throw new Error(
          'La respuesta no tiene la forma esperada { year: number, percentage: number }',
        );
      }

      return { year: body.year, percentage: body.percentage, source: 'DANE' };
    } catch (error) {
      this.logger.warn(
        `No se pudo consultar el IPC en ${url}: ` +
          (error instanceof Error ? error.message : String(error)),
      );
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  private isValidDaneResponse(value: unknown): value is { year: number; percentage: number } {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const candidate = value as Record<string, unknown>;
    return (
      typeof candidate.year === 'number' &&
      Number.isInteger(candidate.year) &&
      typeof candidate.percentage === 'number' &&
      Number.isFinite(candidate.percentage)
    );
  }
}
