import { zodResolver } from '@hookform/resolvers/zod';
import { updateProfileSchema, type UpdateProfileInput } from '@llave/shared';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import UserAvatar from '@/components/common/UserAvatar';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { useMe, useUpdateMe } from '@/services/auth.service';

const EMPTY_VALUES: UpdateProfileInput = { name: '', phone: '', avatarUrl: '' };

/**
 * Formulario de edición del perfil propio (nombre, teléfono, foto de
 * perfil), compartido por las páginas de perfil de los tres roles. El
 * correo no es editable en esta versión (Bloque 3).
 */
function ProfileForm(): JSX.Element {
  const { data: user, isLoading } = useMe();
  const updateMeMutation = useUpdateMe();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (user) {
      reset({ name: user.name, phone: user.phone ?? '', avatarUrl: user.avatarUrl ?? '' });
    }
  }, [user, reset]);

  const previewAvatarUrl = watch('avatarUrl');

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await updateMeMutation.mutateAsync({
        name: values.name,
        phone: values.phone ? values.phone : undefined,
        avatarUrl: values.avatarUrl ? values.avatarUrl : undefined,
      });
      toast.success('Tu perfil se actualizó correctamente.');
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos actualizar tu perfil. Intenta de nuevo.'),
      );
    }
  });

  if (isLoading || !user) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-10">
          <div
            role="status"
            aria-label="Cargando perfil"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tu información</CardTitle>
        <CardDescription>Actualiza tus datos de contacto y tu foto de perfil.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <FormError message={errorMessage} />

          <div className="flex items-center gap-4">
            <UserAvatar name={user.name} avatarUrl={previewAvatarUrl || user.avatarUrl} />
            <div className="text-xs text-muted-foreground">
              Pega la URL de una imagen ya publicada. La subida directa de fotos llega próximamente.
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Nombre completo</Label>
            <Input
              id="name"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errors.name && <span className="text-xs text-destructive">{errors.name.message}</span>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input id="email" value={user.email} disabled />
            <span className="text-xs text-muted-foreground">
              Tu correo no se puede cambiar por ahora.
            </span>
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
            {errors.phone && (
              <span className="text-xs text-destructive">{errors.phone.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="avatarUrl">URL de tu foto de perfil</Label>
            <Input
              id="avatarUrl"
              type="url"
              placeholder="https://..."
              aria-invalid={Boolean(errors.avatarUrl)}
              {...register('avatarUrl')}
            />
            {errors.avatarUrl && (
              <span className="text-xs text-destructive">{errors.avatarUrl.message}</span>
            )}
          </div>

          <Button type="submit" disabled={isSubmitting} className="sm:self-start">
            {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default ProfileForm;
