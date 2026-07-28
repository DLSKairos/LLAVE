interface InvitationTemplateParams {
  name: string;
  inviteUrl: string;
  inviterName: string;
  /** Etiqueta en español colombiano del rol invitado, p. ej. "arrendatario" o "agente". */
  roleLabel: string;
  expirationDays: number;
}

/**
 * Plantilla `tenant-invitation` (sección 9.4 del documento maestro). Se
 * reutiliza también para la invitación de agente (`AgencyService.inviteAgent`)
 * — el flujo es idéntico (token de invitación de un solo uso vía
 * `AuthService.generateInvitationToken`), solo cambia el texto según el rol.
 */
export function tenantInvitationTemplate({
  name,
  inviteUrl,
  inviterName,
  roleLabel,
  expirationDays,
}: InvitationTemplateParams): { subject: string; html: string } {
  const subject = `${inviterName} te invitó a LLAVE como ${roleLabel}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">¡Hola, ${name}!</h1>
      <p><strong>${inviterName}</strong> te invitó a unirte a <strong>LLAVE</strong> como ${roleLabel}.</p>
      <p>Crea tu contraseña para activar tu cuenta y empezar a usar la plataforma:</p>
      <p style="margin: 24px 0;">
        <a href="${inviteUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Aceptar invitación
        </a>
      </p>
      <p>Este enlace vence en ${expirationDays} días y solo se puede usar una vez.</p>
      <p>Si no esperabas esta invitación, puedes ignorar este correo.</p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
