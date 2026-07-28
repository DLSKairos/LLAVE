interface WelcomeTemplateParams {
  name: string;
}

export function welcomeTemplate({ name }: WelcomeTemplateParams): {
  subject: string;
  html: string;
} {
  const subject = '¡Bienvenido a LLAVE!';
  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h1 style="color:#111;">¡Hola, ${name}!</h1>
      <p>Bienvenido a <strong>LLAVE</strong>, la app que digitaliza tus arriendos de principio a fin.</p>
      <p>Ya puedes ingresar a tu cuenta y empezar a gestionar tus inmuebles y contratos de forma simple y segura.</p>
      <p style="margin-top: 24px;">Llave en mano, arriendo en paz.</p>
      <p style="color:#888; font-size:12px; margin-top:32px;">Kairos · DLS Group SAS</p>
    </div>
  `;
  return { subject, html };
}
