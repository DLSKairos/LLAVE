import { zodResolver } from '@hookform/resolvers/zod';
import { magicLinkRequestSchema, type MagicLinkRequestInput } from '@llave/shared';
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
import { useMagicLinkRequest } from '@/services/auth.service';

function MagicLinkPage(): JSX.Element {
  const magicLinkMutation = useMagicLinkRequest();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MagicLinkRequestInput>({
    resolver: zodResolver(magicLinkRequestSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await magicLinkMutation.mutateAsync(values);
      setSentTo(values.email);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos enviar el enlace. Intenta de nuevo.'));
    }
  });

  if (sentTo) {
    return (
      <AuthLayout title="Revisa tu correo">
        <div className="flex flex-col items-center gap-3 text-center">
          <MailCheck className="size-10 text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            Te enviamos un enlace de acceso a{' '}
            <span className="font-medium text-foreground">{sentTo}</span>. Ábrelo desde este mismo
            dispositivo para ingresar sin contraseña.
          </p>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => setSentTo(null)}
          >
            Enviar a otro correo
          </Button>
          <Link to="/login" className="text-sm font-medium text-primary hover:underline">
            Volver a ingresar con contraseña
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Ingresar con magic link"
      description="Te enviamos un enlace a tu correo para ingresar sin contraseña."
      footer={
        <Link to="/login" className="font-medium text-primary hover:underline">
          Volver a ingresar con contraseña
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
          {isSubmitting ? 'Enviando...' : 'Enviar enlace de acceso'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default MagicLinkPage;
