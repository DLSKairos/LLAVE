import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordSchema } from '@llave/shared';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import AuthLayout from '@/components/common/AuthLayout';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { useResetPassword } from '@/services/auth.service';

/** Extiende el schema compartido con la confirmación de contraseña, solo para este formulario. */
const resetPasswordFormSchema = resetPasswordSchema
  .extend({
    confirmPassword: z.string().min(8, { message: 'Confirma tu nueva contraseña' }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;

function ResetPasswordPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const resetPasswordMutation = useResetPassword();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { token },
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await resetPasswordMutation.mutateAsync({ token: values.token, password: values.password });
      setIsDone(true);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos actualizar tu contraseña. Solicita un nuevo enlace.'),
      );
    }
  });

  if (!token) {
    return (
      <AuthLayout title="Enlace inválido">
        <div className="flex flex-col items-center gap-3 text-center">
          <AlertTriangle className="size-10 text-destructive" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            Este enlace de recuperación no es válido. Solicita uno nuevo.
          </p>
          <Button asChild className="w-full">
            <Link to="/forgot-password">Solicitar nuevo enlace</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (isDone) {
    return (
      <AuthLayout title="Contraseña actualizada">
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="size-10 text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            Tu contraseña fue actualizada. Ya puedes ingresar con tu nueva contraseña.
          </p>
          <Button asChild className="w-full">
            <Link to="/login">Ir a ingresar</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Crea una nueva contraseña"
      description="Ingresa y confirma tu nueva contraseña."
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <FormError message={errorMessage} />
        <input type="hidden" {...register('token')} />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Nueva contraseña</Label>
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
          {isSubmitting ? 'Actualizando...' : 'Actualizar contraseña'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default ResetPasswordPage;
