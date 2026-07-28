import { zodResolver } from '@hookform/resolvers/zod';
import { acceptInvitationSchema } from '@llave/shared';
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import AuthLayout from '@/components/common/AuthLayout';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { getDashboardPathForRole } from '@/lib/routes';
import { useAcceptInvitation } from '@/services/auth.service';

/** El token viaja por la URL, no por el formulario; se agrega la confirmación de contraseña. */
const acceptInvitationFormSchema = acceptInvitationSchema
  .omit({ token: true })
  .extend({
    confirmPassword: z.string().min(8, { message: 'Confirma tu contraseña' }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type AcceptInvitationFormInput = z.infer<typeof acceptInvitationFormSchema>;

/**
 * `/invite/:token` — aceptación de invitación de arrendatario o agente
 * (sección 8.1). El backend no expone un endpoint para validar el token
 * antes de enviar el formulario, así que un token inválido o expirado se
 * detecta recién al enviar: se muestra el mensaje del backend junto con un
 * link a `/login`.
 */
function InvitePage(): JSX.Element {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const acceptInvitationMutation = useAcceptInvitation();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInvitationFormInput>({
    resolver: zodResolver(acceptInvitationFormSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!token) return;
    setErrorMessage(null);
    try {
      const { user } = await acceptInvitationMutation.mutateAsync({
        token,
        name: values.name,
        password: values.password,
      });
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'Tu invitación no es válida o ya expiró. Solicita una nueva.'),
      );
    }
  });

  if (!token) {
    return (
      <AuthLayout title="Invitación inválida">
        <div className="flex flex-col items-center gap-3 text-center">
          <AlertTriangle className="size-10 text-destructive" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            Este enlace de invitación no incluye un código válido. Pídele a quien te invitó que te
            envíe uno nuevo.
          </p>
          <Button asChild className="w-full">
            <Link to="/login">Ir a iniciar sesión</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Crea tu cuenta"
      description="Completa tus datos para aceptar la invitación y empezar a usar LLAVE."
      footer={
        <span>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Ingresa
          </Link>
        </span>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <FormError message={errorMessage} />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nombre completo</Label>
          <Input
            id="name"
            autoComplete="name"
            placeholder="Ana María Gómez"
            aria-invalid={Boolean(errors.name)}
            {...register('name')}
          />
          {errors.name && <span className="text-xs text-destructive">{errors.name.message}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Contraseña</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          {errors.password && (
            <span className="text-xs text-destructive">{errors.password.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirmPassword">Confirma tu contraseña</Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Repite tu contraseña"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <span className="text-xs text-destructive">{errors.confirmPassword.message}</span>
          )}
        </div>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta y continuar'}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          ¿Problemas para aceptar tu invitación?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Inicia sesión
          </Link>{' '}
          o pídele a quien te invitó que te envíe un nuevo enlace.
        </p>
      </form>
    </AuthLayout>
  );
}

export default InvitePage;
