import { formatCurrency, formatPeriod } from '@llave/shared';

interface PaymentConfirmedTemplateParams {
  recipientName: string;
  propertyName: string;
  period: string;
  amount: number;
  receiptNumber: number;
}

/**
 * Plantilla `payment-confirmed` (sección 9.4): pago recibido, con el recibo
 * en PDF como adjunto (`MailService.send({ attachments })`). Se envía tanto
 * al arrendatario como al arrendador (Bloque 7).
 */
export function paymentConfirmedTemplate({
  recipientName,
  propertyName,
  period,
  amount,
  receiptNumber,
}: PaymentConfirmedTemplateParams): { subject: string; html: string } {
  const subject = `Pago recibido — ${propertyName} (${formatPeriod(period)})`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">¡Hola, ${recipientName}!</h1>
      <p>Se confirmó el pago del arriendo de <strong>${propertyName}</strong> correspondiente a <strong>${formatPeriod(period)}</strong>.</p>
      <p>Monto pagado: <strong>${formatCurrency(amount)}</strong></p>
      <p>Recibo No. <strong>${receiptNumber}</strong> adjunto a este correo.</p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
