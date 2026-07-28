import { formatCurrency } from '@llave/shared';

interface ContractSignedTemplateParams {
  recipientName: string;
  propertyName: string;
  propertyAddress: string;
  canon: number;
  contractUrl: string;
}

/**
 * Plantilla `contract-signed` (sección 9.4): contrato firmado por ambas
 * partes. Se envía tanto al arrendador como al arrendatario, con el PDF
 * firmado como adjunto (`MailService.send({ attachments })`).
 */
export function contractSignedTemplate({
  recipientName,
  propertyName,
  propertyAddress,
  canon,
  contractUrl,
}: ContractSignedTemplateParams): { subject: string; html: string } {
  const subject = `Contrato de "${propertyName}" firmado y activo`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">¡Hola, ${recipientName}!</h1>
      <p>El contrato de arrendamiento del inmueble <strong>${propertyName}</strong> (${propertyAddress}) ya fue firmado por ambas partes y quedó <strong>activo</strong>.</p>
      <p>Canon mensual: <strong>${formatCurrency(canon)}</strong></p>
      <p>Adjuntamos el PDF firmado para tus registros.</p>
      <p style="margin: 24px 0;">
        <a href="${contractUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Ver contrato
        </a>
      </p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
