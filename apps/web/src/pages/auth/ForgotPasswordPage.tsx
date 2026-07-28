import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@llave/shared';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import AuthLayout from '@/components/common/AuthLayout';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { useForgotPassword } from '@/services/auth.service';

function ForgotPasswordPage(): JSX.Element {
  const forgotPasswordMutation = useForgotPassword();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await forgotPasswordMutation.mutateAsync(values);
      setSentTo(values.email);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos enviar el correo de recuperación. Intenta de nuevo.'),
      );
    }
  });

  if (sentTo) {
    return (
      <AuthLayout title="Revisa tu correo">
        <div className="flex flex-col items-center gap-3 text-center">
          <MailCheck className="size-10 text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            Si <span className="font-medium text-foreground">{sentTo}</span> está registrado, te
            enviamos un enlace para restablecer tu contraseña.
          </p>
          <Link to="/login" className="text-sm font-medium text-primary hover:underline">
            Volver a ingresar
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="¿Olvidaste tu contraseña?"
      description="Ingresa tu correo y te enviaremos un enlace para restablecerla."
      footer={
        <Link to="/login" className="font-medium text-primary hover:underline">
          Volver a ingresar
        </Link>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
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

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Enviando...' : 'Enviar enlace de recuperación'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
