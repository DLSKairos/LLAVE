import { formatCurrency, formatPeriod } from '@llave/shared';

interface PaymentOverdueTemplateParams {
  recipientName: string;
  propertyName: string;
  period: string;
  amount: number;
  daysOverdue: number;
  ctaUrl: string;
  /** `true` para el arrendatario (CTA "Pagar ahora"), `false` para el arrendador (CTA "Ver pago"). */
  isTenant: boolean;
}

/**
 * Plantilla `payment-overdue` (sección 9.4): aviso de mora. Se reutiliza
 * para dos alertas distintas del cron (sección 10, Bloque 8):
 *  - Mora a los 3 días exactos de `OVERDUE` (a ambas partes).
 *  - Recordatorio diario mientras el pago siga en mora (solo al arrendatario).
 */
export function paymentOverdueTemplate({
  recipientName,
  propertyName,
  period,
  amount,
  daysOverdue,
  ctaUrl,
  isTenant,
}: PaymentOverdueTemplateParams): { subject: string; html: string } {
  const subject = `Pago en mora — ${propertyName} (${formatPeriod(period)})`;
  const ctaLabel = isTenant ? 'Pagar ahora' : 'Ver pago';
  const intro = isTenant
    ? `El pago del arriendo de <strong>${propertyName}</strong> correspondiente a <strong>${formatPeriod(period)}</strong> está en mora desde hace <strong>${daysOverdue} día(s)</strong>.`
    : `El pago del arriendo de <strong>${propertyName}</strong> correspondiente a <strong>${formatPeriod(period)}</strong> está en mora desde hace <strong>${daysOverdue} día(s)</strong> por parte de tu arrendatario.`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#b91c1c;">Hola, ${recipientName}</h1>
      <p>${intro}</p>
      <p>Monto pendiente: <strong>${formatCurrency(amount)}</strong></p>
      <p style="margin: 24px 0;">
        <a href="${ctaUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          ${ctaLabel}
        </a>
      </p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
