import {
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Query,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { createReadStream, promises as fs } from 'fs';
import { extname } from 'path';
import { Public } from '../common/decorators/public.decorator';
import { StorageService } from './storage.service';

const CONTENT_TYPES_BY_EXTENSION: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

/**
 * Sirve los archivos guardados en disco local por `StorageService` cuando
 * Supabase Storage no está configurado (modo desarrollo). Equivalente
 * funcional a una URL firmada de Supabase: es pública en el sentido de que
 * no exige sesión, pero SOLO responde si la firma HMAC y la expiración
 * (generadas por `StorageService.getSignedUrl`) son válidas — nunca sirve
 * archivos "a secas" por su path.
 */
@Public()
@Controller('uploads')
export class LocalUploadsController {
  constructor(private readonly storageService: StorageService) {}

  @Get('*')
  async serve(
    @Param('0') wildcardPath: string,
    @Query('expires') expires: string,
    @Query('token') token: string,
    @Res() res: Response,
  ): Promise<void> {
    if (
      !expires ||
      !token ||
      !this.storageService.isValidLocalSignature(wildcardPath, expires, token)
    ) {
      throw new ForbiddenException('El enlace del archivo no es válido o ya expiró');
    }

    const absolutePath = this.storageService.resolveLocalPath(wildcardPath);

    // Fix de seguridad (defensa en profundidad, path traversal): aunque el
    // acceso ya exige una firma HMAC válida, se verifica explícitamente que
    // la ruta resuelta siga dentro de `.uploads/` antes de leer el archivo.
    if (!this.storageService.isWithinLocalUploadsDir(absolutePath)) {
      throw new ForbiddenException('El enlace del archivo no es válido o ya expiró');
    }

    try {
      await fs.access(absolutePath);
    } catch {
      throw new NotFoundException('El archivo no existe');
    }

    const contentType =
      CONTENT_TYPES_BY_EXTENSION[extname(absolutePath).toLowerCase()] ?? 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    createReadStream(absolutePath).pipe(res);
  }
}
