import { APP_NAME, APP_TAGLINE } from '@llave/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

interface AuthLayoutProps {
  title: string;
  description?: string;
  children: ReactNode;
  /** Contenido adicional debajo de la tarjeta (links secundarios, etc). */
  footer?: ReactNode;
}

/** Layout compartido por todas las pantallas de autenticación (sección 8.1). */
function AuthLayout({ title, description, children, footer }: AuthLayoutProps): JSX.Element {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/40 px-4 py-10">
      <Link to="/" className="flex flex-col items-center gap-1 text-center">
        <span className="text-2xl font-bold tracking-tight text-primary">{APP_NAME}</span>
        <span className="text-sm text-muted-foreground">{APP_TAGLINE}</span>
      </Link>

      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">{children}</CardContent>
      </Card>

      {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
    </main>
  );
}

export default AuthLayout;
