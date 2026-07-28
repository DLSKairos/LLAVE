interface MagicLinkTemplateParams {
  name: string;
  magicLinkUrl: string;
  expirationMinutes: number;
}

export function magicLinkTemplate({
  name,
  magicLinkUrl,
  expirationMinutes,
}: MagicLinkTemplateParams): { subject: string; html: string } {
  const subject = 'Tu enlace de acceso a LLAVE';
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">Hola, ${name}</h1>
      <p>Usa este enlace para ingresar a tu cuenta de LLAVE sin contraseña:</p>
      <p style="margin: 24px 0;">
        <a href="${magicLinkUrl}" style="background:#111;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Ingresar a LLAVE
        </a>
      </p>
      <p>Este enlace vence en ${expirationMinutes} minutos y solo se puede usar una vez.</p>
      <p>Si tú no solicitaste este acceso, puedes ignorar este correo.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
