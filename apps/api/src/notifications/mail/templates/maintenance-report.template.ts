interface MaintenanceReportTemplateParams {
  recipientName: string;
  propertyName: string;
  propertyAddress: string;
  description: string;
  urgencyLabel: string;
  reportUrl: string;
}

/**
 * Plantilla `maintenance-report` (sección 9.4): nuevo reporte de
 * mantenimiento. `MaintenanceService.create` la usa para notificar a la
 * contraparte (el landlord/staff del inmueble si reportó el arrendatario, o
 * el arrendatario del contrato activo si reportó el arrendador) — Bloque 10.
 */
export function maintenanceReportTemplate({
  recipientName,
  propertyName,
  propertyAddress,
  description,
  urgencyLabel,
  reportUrl,
}: MaintenanceReportTemplateParams): { subject: string; html: string } {
  const subject = `Nuevo reporte de mantenimiento — ${propertyName}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">¡Hola, ${recipientName}!</h1>
      <p>Se reportó un daño en <strong>${propertyName}</strong> (${propertyAddress}) con urgencia <strong>${urgencyLabel}</strong>.</p>
      <p style="background:#f5f5f5; border-radius:8px; padding:12px 16px; color:#333;">${description}</p>
      <p>Ya estamos analizando el reporte con inteligencia artificial para darte un diagnóstico inicial.</p>
      <p style="margin: 24px 0;">
        <a href="${reportUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Ver el reporte
        </a>
      </p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
