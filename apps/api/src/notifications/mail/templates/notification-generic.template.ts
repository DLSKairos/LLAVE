interface NotificationGenericTemplateParams {
  recipientName: string;
  title: string;
  body: string;
  ctaUrl?: string;
  ctaLabel?: string;
}

/**
 * Plantilla genérica de notificación (sección 9.4, Bloque 8): usada por
 * `NotificationsService.notify()` para el canal EMAIL cuando el flujo que
 * origina la notificación no tiene una plantilla específica propia (p. ej.
 * "cobro generado" o las alertas del cron). Los flujos que ya tienen una
 * plantilla rica con su propio diseño (contract-sent, contract-signed,
 * payment-confirmed...) NO pasan por esta plantilla — ver
 * `NotificationsService.recordEmailAlreadySent`.
 */
export function notificationGenericTemplate({
  recipientName,
  title,
  body,
  ctaUrl,
  ctaLabel,
}: NotificationGenericTemplateParams): { subject: string; html: string } {
  const subject = title;
  const cta = ctaUrl
    ? `
      <p style="margin: 24px 0;">
        <a href="${ctaUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          ${ctaLabel ?? 'Ver en LLAVE'}
        </a>
      </p>
    `
    : '';
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">Hola, ${recipientName}</h1>
      <p style="font-size:16px; font-weight:600;">${title}</p>
      <p>${body}</p>
      ${cta}
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
