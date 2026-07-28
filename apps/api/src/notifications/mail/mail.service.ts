import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { AppConfig } from '../../config/configuration';

interface MailAttachment {
  filename: string;
  content: Buffer;
}

interface SendMailParams {
  to: string | string[];
  subject: string;
  html: string;
  /** Adjuntos del correo (p. ej. el PDF del contrato firmado, sección 9.4). */
  attachments?: MailAttachment[];
}

/**
 * Envuelve el SDK de Resend para el envío de emails transaccionales.
 *
 * Modo desarrollo: si `RESEND_API_KEY` no está configurada (vacía o el
 * placeholder `"..."` del .env.example), el correo NO se envía de verdad —
 * se registra en el logger para poder revisar el contenido durante el
 * desarrollo local, sin que la aplicación falle por falta de credenciales.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null;
  private readonly fromEmail: string;
  private readonly devMode: boolean;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {
    const { apiKey, fromEmail } = this.configService.get('resend', { infer: true });
    this.fromEmail = fromEmail;
    this.devMode = this.isPlaceholder(apiKey);
    this.resend = this.devMode ? null : new Resend(apiKey);

    if (this.devMode) {
      this.logger.warn(
        'RESEND_API_KEY no está configurada. Los emails se registrarán en consola en lugar de enviarse (modo desarrollo).',
      );
    }
  }

  /**
   * Envía el email. Devuelve `true` si se envió (o se simuló en modo
   * desarrollo) correctamente, `false` si Resend devolvió un error — usado
   * por `NotificationsService` para marcar `Notification.status` (SENT /
   * FAILED) del canal EMAIL con precisión, sin cambiar el comportamiento
   * "fire-and-forget" ya existente para el resto de llamadores (ninguno usa
   * el valor de retorno hoy).
   */
  async send({ to, subject, html, attachments }: SendMailParams): Promise<boolean> {
    if (this.devMode || !this.resend) {
      const attachmentsLog = attachments?.length
        ? ` | adjuntos: ${attachments.map((attachment) => attachment.filename).join(', ')}`
        : '';
      this.logger.log(
        `[MODO DEV] Email simulado → destinatario: ${to} | asunto: "${subject}"${attachmentsLog}\n${html}`,
      );
      return true;
    }

    try {
      await this.resend.emails.send({
        from: this.fromEmail,
        to,
        subject,
        html,
        attachments: attachments?.map(({ filename, content }) => ({ filename, content })),
      });
      return true;
    } catch (error) {
      this.logger.error(
        `No se pudo enviar el email a ${to}`,
        error instanceof Error ? error.stack : String(error),
      );
      return false;
    }
  }

  private isPlaceholder(value: string): boolean {
    return !value || value.trim() === '' || value.trim() === '...';
  }
}
