import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, USER_ROLE, type RegisterInput } from '@llave/shared';
import { Building2, User } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '@/components/common/AuthLayout';
import FormError from '@/components/common/FormError';
import RoleSelectCard from '@/components/common/RoleSelectCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { useRegister } from '@/services/auth.service';

function RegisterPage(): JSX.Element {
  const navigate = useNavigate();
  const registerMutation = useRegister();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: USER_ROLE.LANDLORD },
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await registerMutation.mutateAsync(values);
      navigate('/login', {
        replace: true,
        state: { justRegistered: true },
      });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos crear tu cuenta. Intenta de nuevo.'));
    }
  });

  return (
    <AuthLayout
      title="Crea tu cuenta"
      description="Digitaliza la gestión de tus inmuebles en minutos."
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
          <Label htmlFor="phone">Teléfono</Label>
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="300 123 4567"
            aria-invalid={Boolean(errors.phone)}
            {...register('phone')}
          />
          {errors.phone && <span className="text-xs text-destructive">{errors.phone.message}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">¿Cómo vas a usar LLAVE?</span>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <div
                role="radiogroup"
                aria-label="¿Cómo vas a usar LLAVE?"
                className="grid grid-cols-2 gap-3"
              >
                <RoleSelectCard
                  name="role"
                  value={USER_ROLE.LANDLORD}
                  checked={field.value === USER_ROLE.LANDLORD}
                  title="Soy arrendador"
                  description="Administro mis propios inmuebles."
                  icon={<User className="size-4" />}
                  onSelect={field.onChange}
                />
                <RoleSelectCard
                  name="role"
                  value={USER_ROLE.AGENCY_ADMIN}
                  checked={field.value === USER_ROLE.AGENCY_ADMIN}
                  title="Soy inmobiliaria"
                  description="Administro varios inmuebles de terceros."
                  icon={<Building2 className="size-4" />}
                  onSelect={field.onChange}
                />
              </div>
            )}
          />
          {errors.role && <span className="text-xs text-destructive">{errors.role.message}</span>}
        </div>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          ¿Eres arrendatario? Tu arrendador te enviará una invitación para crear tu cuenta.
        </p>
      </form>
    </AuthLayout>
  );
}

export default RegisterPage;
