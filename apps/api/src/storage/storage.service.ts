import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { createHmac, timingSafeEqual } from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';
import { AppConfig } from '../config/configuration';

const DEFAULT_SIGNED_URL_EXPIRES_IN_SECONDS = 3600;

/**
 * Envuelve Supabase Storage (sección 9.2 del documento maestro):
 * `llave-storage/properties/[propertyId]/...` para fotos de inmuebles, y
 * rutas equivalentes para los demás módulos (contratos, inventario,
 * mantenimiento, recibos, pagos) en bloques futuros.
 *
 * Los archivos son SIEMPRE privados (regla absoluta #9): `upload()` guarda
 * el PATH dentro del bucket (nunca una URL), y `getSignedUrl()` es el único
 * método que produce una URL, con expiración.
 *
 * Modo desarrollo: si `SUPABASE_URL`/`SUPABASE_SERVICE_KEY` no están
 * configuradas (vacías o el placeholder `"..."`), no se usa Supabase — los
 * archivos se guardan en disco local (`apps/api/.uploads/`) y las "URLs
 * firmadas" son URLs locales con una firma HMAC + expiración embebidas,
 * servidas por `LocalUploadsController`. La interfaz pública del servicio
 * (`upload` / `getSignedUrl` / `remove`) es idéntica en ambos modos, así que
 * el swap a Supabase real en producción es transparente para quien lo usa.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly devMode: boolean;
  private readonly supabase: SupabaseClient | null;
  private readonly bucketName: string;
  private readonly localUploadsDir: string;
  private readonly signingSecret: string;
  private readonly localBaseUrl: string;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {
    const { url, serviceKey, bucketName } = this.configService.get('supabase', { infer: true });
    const { secret } = this.configService.get('jwt', { infer: true });
    const port = this.configService.get('port', { infer: true });

    this.bucketName = bucketName;
    this.devMode = this.isPlaceholder(url) || this.isPlaceholder(serviceKey);
    this.supabase = this.devMode ? null : createClient(url, serviceKey);
    this.localUploadsDir = path.resolve(process.cwd(), '.uploads');
    this.signingSecret = secret;
    this.localBaseUrl = `http://localhost:${port}`;

    if (this.devMode) {
      this.logger.warn(
        'SUPABASE_URL/SUPABASE_SERVICE_KEY no están configuradas. Los archivos se ' +
          'guardarán en disco local (apps/api/.uploads) en lugar de Supabase Storage (modo desarrollo).',
      );
    }
  }

  /** Sube un archivo al bucket en `storagePath` y devuelve ese mismo path (nunca una URL). */
  async upload(storagePath: string, buffer: Buffer, mimetype: string): Promise<string> {
    if (this.devMode) {
      return this.uploadLocal(storagePath, buffer);
    }

    const { error } = await this.supabase!.storage.from(this.bucketName).upload(
      storagePath,
      buffer,
      { contentType: mimetype, upsert: true },
    );

    if (error) {
      this.logger.error(
        `No se pudo subir el archivo a Supabase Storage: ${storagePath}`,
        error.message,
      );
      throw new InternalServerErrorException('No se pudo subir el archivo');
    }

    return storagePath;
  }

  /** Elimina un archivo del bucket. No lanza error si ya no existe. */
  async remove(storagePath: string): Promise<void> {
    if (this.devMode) {
      await this.removeLocal(storagePath);
      return;
    }

    const { error } = await this.supabase!.storage.from(this.bucketName).remove([storagePath]);

    if (error) {
      this.logger.warn(
        `No se pudo eliminar el archivo de Supabase Storage: ${storagePath} (${error.message})`,
      );
    }
  }

  /** Genera una URL firmada con expiración (por defecto 1 hora) para un path del bucket. */
  async getSignedUrl(
    storagePath: string,
    expiresInSeconds: number = DEFAULT_SIGNED_URL_EXPIRES_IN_SECONDS,
  ): Promise<string> {
    if (this.devMode) {
      return this.getLocalSignedUrl(storagePath, expiresInSeconds);
    }

    const { data, error } = await this.supabase!.storage.from(this.bucketName).createSignedUrl(
      storagePath,
      expiresInSeconds,
    );

    if (error || !data) {
      this.logger.error(
        `No se pudo generar la URL firmada de Supabase Storage: ${storagePath}`,
        error?.message,
      );
      throw new InternalServerErrorException('No se pudo generar la URL del archivo');
    }

    return data.signedUrl;
  }

  /**
   * Valida la firma y expiración de una URL local generada por
   * `getLocalSignedUrl`. Usado únicamente por `LocalUploadsController`
   * (modo desarrollo).
   */
  isValidLocalSignature(storagePath: string, expires: string, token: string): boolean {
    const expiresAt = Number(expires);
    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return false;
    }

    const expectedToken = this.signLocalPath(storagePath, expiresAt);
    const expectedBuffer = Buffer.from(expectedToken);
    const providedBuffer = Buffer.from(token);

    if (expectedBuffer.length !== providedBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, providedBuffer);
  }

  /** Ruta absoluta en disco de un archivo guardado en modo desarrollo. */
  resolveLocalPath(storagePath: string): string {
    return path.join(this.localUploadsDir, storagePath);
  }

  /**
   * Fix de seguridad (defensa en profundidad, path traversal): confirma que
   * una ruta absoluta ya resuelta (`resolveLocalPath`) sigue estando DENTRO
   * de `.uploads/` — la firma HMAC de `isValidLocalSignature` ya protege
   * este endpoint, pero esto evita que un `storagePath` con secuencias
   * `../` (si alguna vez llegara a firmarse por error) pueda escapar del
   * directorio y servir un archivo arbitrario del servidor.
   */
  isWithinLocalUploadsDir(absolutePath: string): boolean {
    return absolutePath.startsWith(this.localUploadsDir + path.sep);
  }

  // ─── Modo desarrollo (disco local) ───────────────────────────────────

  private async uploadLocal(storagePath: string, buffer: Buffer): Promise<string> {
    const absolutePath = this.resolveLocalPath(storagePath);
    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, buffer);
    return storagePath;
  }

  private async removeLocal(storagePath: string): Promise<void> {
    const absolutePath = this.resolveLocalPath(storagePath);
    try {
      await fs.unlink(absolutePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.warn(`No se pudo eliminar el archivo local: ${storagePath}`);
      }
    }
  }

  private getLocalSignedUrl(storagePath: string, expiresInSeconds: number): string {
    const expiresAt = Date.now() + expiresInSeconds * 1000;
    const token = this.signLocalPath(storagePath, expiresAt);
    const encodedPath = storagePath
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');

    return `${this.localBaseUrl}/api/uploads/${encodedPath}?expires=${expiresAt}&token=${token}`;
  }

  private signLocalPath(storagePath: string, expiresAt: number): string {
    return createHmac('sha256', this.signingSecret)
      .update(`${storagePath}:${expiresAt}`)
      .digest('hex');
  }

  private isPlaceholder(value: string): boolean {
    return !value || value.trim() === '' || value.trim() === '...';
  }
}
