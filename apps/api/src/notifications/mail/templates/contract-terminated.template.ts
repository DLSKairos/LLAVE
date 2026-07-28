interface ContractTerminatedTemplateParams {
  recipientName: string;
  propertyName: string;
  propertyAddress: string;
  terminatedByName: string;
}

/**
 * Plantilla `contract-terminated`: aviso de terminación anticipada del
 * contrato a ambas partes. No está en la lista explícita de la sección 9.4
 * del documento maestro (que enumera las plantillas conocidas al momento de
 * escribirlo) — se agrega ahora siguiendo el mismo patrón porque
 * `POST /:id/terminate` (sección 7) requiere notificar a ambas partes por
 * email.
 */
export function contractTerminatedTemplate({
  recipientName,
  propertyName,
  propertyAddress,
  terminatedByName,
}: ContractTerminatedTemplateParams): { subject: string; html: string } {
  const subject = `Contrato de "${propertyName}" terminado`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">Hola, ${recipientName}</h1>
      <p>${terminatedByName} terminó anticipadamente el contrato de arrendamiento del inmueble <strong>${propertyName}</strong> (${propertyAddress}).</p>
      <p>Si tienes dudas sobre este cambio, comunícate directamente con la otra parte del contrato.</p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
