import { formatCurrency } from '@llave/shared';

interface ContractSentTemplateParams {
  tenantName: string;
  landlordName: string;
  propertyName: string;
  propertyAddress: string;
  canon: number;
  contractUrl: string;
}

/** Plantilla `contract-sent` (sección 9.4): contrato listo para firmar. */
export function contractSentTemplate({
  tenantName,
  landlordName,
  propertyName,
  propertyAddress,
  canon,
  contractUrl,
}: ContractSentTemplateParams): { subject: string; html: string } {
  const subject = `${landlordName} te envió un contrato de arrendamiento para firmar`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">¡Hola, ${tenantName}!</h1>
      <p><strong>${landlordName}</strong> te envió el contrato de arrendamiento del inmueble <strong>${propertyName}</strong> (${propertyAddress}) para tu firma.</p>
      <p>Canon mensual: <strong>${formatCurrency(canon)}</strong></p>
      <p style="margin: 24px 0;">
        <a href="${contractUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Ver y firmar contrato
        </a>
      </p>
      <p>Revisa con calma las condiciones del contrato antes de firmar con tu firma biométrica.</p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
