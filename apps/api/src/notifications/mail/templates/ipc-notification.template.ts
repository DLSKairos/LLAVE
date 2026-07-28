import { formatCurrency } from '@llave/shared';

interface IpcNotificationTemplateParams {
  landlordName: string;
  propertyName: string;
  currentCanon: number;
  /** `null` si `IpcService.getCurrentIpc()` no tiene una fuente configurada (ver plantilla). */
  percentage: number | null;
  /** `null` junto con `percentage` — ver arriba. */
  estimatedNewCanon: number | null;
  renewUrl: string;
}

/**
 * Plantilla `ipc-notification` (sección 9.4): aviso de incremento IPC.
 * `NotificationsCronService.runMonthlyIpcAlerts` (Bloque 11) la envía al
 * arrendador de cada contrato ACTIVE/EXPIRING_SOON cuyo `endDate` esté a 30
 * días o menos: canon actual, IPC aplicable, nuevo canon estimado
 * (`formatCurrency`) y CTA para iniciar la renovación.
 *
 * Si no hay un IPC configurado (`percentage`/`estimatedNewCanon` en `null`,
 * ver `IpcService.getCurrentIpc`), el correo no inventa una cifra: invita al
 * arrendador a configurarlo manualmente (o a fijar el canon explícito al
 * renovar) en lugar de mostrar un estimado.
 */
export function ipcNotificationTemplate({
  landlordName,
  propertyName,
  currentCanon,
  percentage,
  estimatedNewCanon,
  renewUrl,
}: IpcNotificationTemplateParams): { subject: string; html: string } {
  const subject = `El contrato de "${propertyName}" está próximo a vencer: revisa el reajuste de IPC`;

  const ipcSection =
    percentage !== null && estimatedNewCanon !== null
      ? `
      <p>Canon actual: <strong>${formatCurrency(currentCanon)}</strong></p>
      <p>IPC aplicable: <strong>${percentage.toFixed(2)}%</strong></p>
      <p>Nuevo canon estimado: <strong>${formatCurrency(estimatedNewCanon)}</strong></p>
      <p style="color:#888; font-size:13px;">La Ley 820 de 2003 permite reajustar el canon hasta en el 100% del IPC del año calendario anterior.</p>
    `
      : `
      <p>Canon actual: <strong>${formatCurrency(currentCanon)}</strong></p>
      <p>Aún no tenemos un IPC configurado para estimar el reajuste automáticamente. Configúralo o define el nuevo canon manualmente al iniciar la renovación.</p>
    `;

  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">¡Hola, ${landlordName}!</h1>
      <p>El contrato de arrendamiento de <strong>${propertyName}</strong> está próximo a vencer.</p>
      ${ipcSection}
      <p style="margin: 24px 0;">
        <a href="${renewUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Iniciar renovación
        </a>
      </p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
