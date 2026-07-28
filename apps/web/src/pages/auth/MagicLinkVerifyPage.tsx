import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '@/components/common/AuthLayout';
import { Button } from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api';
import { getDashboardPathForRole } from '@/lib/routes';
import { useMagicLinkVerify } from '@/services/auth.service';

/** Pantalla de verificación de `/magic-link/verify?token=...` (sección 8.1). */
function MagicLinkVerifyPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const magicLinkVerify = useMagicLinkVerify();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasAttempted = useRef(false);
  const token = searchParams.get('token');

  useEffect(() => {
    if (hasAttempted.current) return;
    hasAttempted.current = true;

    if (!token) {
      setErrorMessage('El enlace de acceso no incluye un token válido.');
      return;
    }

    magicLinkVerify
      .mutateAsync(token)
      .then(({ user }) => {
        navigate(getDashboardPathForRole(user.role), { replace: true });
      })
      .catch((error: unknown) => {
        setErrorMessage(getApiErrorMessage(error, 'El enlace de acceso no es válido o ya expiró.'));
      });
    // Solo se ejecuta una vez al montar, con el token de la URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (errorMessage) {
    return (
      <AuthLayout title="Enlace inválido">
        <div className="flex flex-col items-center gap-3 text-center">
          <AlertTriangle className="size-10 text-destructive" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">{errorMessage}</p>
          <Button asChild className="w-full">
            <Link to="/magic-link">Solicitar un nuevo enlace</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Verificando tu enlace...">
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <div
          role="status"
          aria-label="Verificando"
          className="size-8 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
        <p className="text-sm text-muted-foreground">
          Estamos iniciando tu sesión, espera un momento.
        </p>
      </div>
    </AuthLayout>
  );
}

export default MagicLinkVerifyPage;
