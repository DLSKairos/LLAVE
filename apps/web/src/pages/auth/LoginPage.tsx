import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@llave/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '@/components/common/AuthLayout';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/Tooltip';
import { getApiErrorMessage } from '@/lib/api';
import { getDashboardPathForRole } from '@/lib/routes';
import { useLogin } from '@/services/auth.service';

interface LoginLocationState {
  justRegistered?: boolean;
}

function LoginPage(): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLogin();
  const justRegistered = (location.state as LoginLocationState | null)?.justRegistered ?? false;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      const { user } = await loginMutation.mutateAsync(values);
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos iniciar tu sesión. Intenta de nuevo.'));
    }
  });

  return (
    <AuthLayout
      title="Ingresa a tu cuenta"
      description="Gestiona tus inmuebles y contratos en un solo lugar."
      footer={
        <span>
          ¿Todavía no tienes cuenta?{' '}
          <Link to="/register" className="font-medium text-primary hover:underline">
            Regístrate
          </Link>
        </span>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {justRegistered && !errorMessage && (
          <p className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-primary">
            Tu cuenta fue creada. Ingresa con tu correo y contraseña.
          </p>
        )}
        <FormError message={errorMessage} />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Correo electrónico</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
          {errors.email && <span className="text-xs text-destructive">{errors.email.message}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Contraseña</Label>
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          {errors.password && (
            <span className="text-xs text-destructive">{errors.password.message}</span>
          )}
        </div>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Ingresando...' : 'Ingresar'}
        </Button>

        <div className="relative flex items-center py-1">
          <span className="h-px flex-1 bg-border" />
          <span className="px-3 text-xs text-muted-foreground">o</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0}>
              <Button type="button" variant="outline" className="w-full" disabled>
                Continuar con Google
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>Próximamente</TooltipContent>
        </Tooltip>

        <Link
          to="/magic-link"
          className="text-center text-sm font-medium text-primary hover:underline"
        >
          Ingresar con magic link
        </Link>
      </form>
    </AuthLayout>
  );
}

export default LoginPage;
