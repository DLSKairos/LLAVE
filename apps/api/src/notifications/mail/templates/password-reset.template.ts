interface PasswordResetTemplateParams {
  name: string;
  resetUrl: string;
  expiresIn: string;
}

export function passwordResetTemplate({ name, resetUrl, expiresIn }: PasswordResetTemplateParams): {
  subject: string;
  html: string;
} {
  const subject = 'Recupera tu contraseña de LLAVE';
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">Hola, ${name}</h1>
      <p>Recibimos una solicitud para restablecer tu contraseña de LLAVE.</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Cambiar mi contraseña
        </a>
      </p>
      <p>Este enlace vence en ${expiresIn} y solo se puede usar una vez.</p>
      <p>Si tú no solicitaste este cambio, puedes ignorar este correo — tu contraseña seguirá siendo la misma.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
