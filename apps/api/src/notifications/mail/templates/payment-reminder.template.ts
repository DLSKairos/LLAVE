import { formatCurrency, formatDateLong, formatPeriod } from '@llave/shared';

interface PaymentReminderTemplateParams {
  recipientName: string;
  propertyName: string;
  period: string;
  amount: number;
  dueDate: Date;
  payUrl: string;
}

/**
 * Plantilla `payment-reminder` (sección 9.4): recordatorio de pago próximo.
 * `NotificationsCronService` la usa 10 días antes del `dueDate` de un
 * `Payment` PENDING (Bloque 8, sección 10).
 */
export function paymentReminderTemplate({
  recipientName,
  propertyName,
  period,
  amount,
  dueDate,
  payUrl,
}: PaymentReminderTemplateParams): { subject: string; html: string } {
  const subject = `Recordatorio: tu arriendo de ${propertyName} vence pronto`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">¡Hola, ${recipientName}!</h1>
      <p>Este es un recordatorio de que el pago del arriendo de <strong>${propertyName}</strong> correspondiente a <strong>${formatPeriod(period)}</strong> vence el <strong>${formatDateLong(dueDate)}</strong>.</p>
      <p>Monto a pagar: <strong>${formatCurrency(amount)}</strong></p>
      <p style="margin: 24px 0;">
        <a href="${payUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Pagar ahora
        </a>
      </p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
