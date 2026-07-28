import { zodResolver } from '@hookform/resolvers/zod';
import { agencySchema, type Agency, type AgencyFormInput } from '@llave/shared';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { useCreateAgency, useUpdateAgency } from '@/services/agency.service';

const EMPTY_VALUES: AgencyFormInput = { name: '', nit: '', phone: '', address: '', logoUrl: '' };

interface AgencyFormProps {
  /** `create`: onboarding del AGENCY_ADMIN sin agencia. `edit`: edición de una agencia existente. */
  mode: 'create' | 'edit';
  agency?: Agency;
}

/** Formulario de creación/edición de los datos de la inmobiliaria (solo AGENCY_ADMIN). */
function AgencyForm({ mode, agency }: AgencyFormProps): JSX.Element {
  const createAgencyMutation = useCreateAgency();
  const updateAgencyMutation = useUpdateAgency();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AgencyFormInput>({
    resolver: zodResolver(agencySchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (mode === 'edit' && agency) {
      reset({
        name: agency.name,
        nit: agency.nit ?? '',
        phone: agency.phone ?? '',
        address: agency.address ?? '',
        logoUrl: agency.logoUrl ?? '',
      });
    }
  }, [agency, mode, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    const payload = {
      name: values.name,
      nit: values.nit ? values.nit : undefined,
      phone: values.phone ? values.phone : undefined,
      address: values.address ? values.address : undefined,
      logoUrl: values.logoUrl ? values.logoUrl : undefined,
    };

    try {
      if (mode === 'create') {
        await createAgencyMutation.mutateAsync(payload);
        toast.success('Tu inmobiliaria fue creada correctamente.');
      } else {
        await updateAgencyMutation.mutateAsync(payload);
        toast.success('Los datos de tu inmobiliaria se actualizaron.');
      }
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          mode === 'create'
            ? 'No pudimos crear tu inmobiliaria. Intenta de nuevo.'
            : 'No pudimos actualizar los datos. Intenta de nuevo.',
        ),
      );
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? 'Crea tu inmobiliaria' : 'Datos de la inmobiliaria'}
        </CardTitle>
        <CardDescription>
          {mode === 'create'
            ? 'Antes de invitar agentes o gestionar inmuebles, cuéntanos sobre tu inmobiliaria.'
            : 'Esta información es visible para tus agentes y arrendatarios.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <FormError message={errorMessage} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="agency-name">Nombre de la inmobiliaria</Label>
            <Input
              id="agency-name"
              placeholder="Inmobiliaria Los Andes"
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errors.name && <span className="text-xs text-destructive">{errors.name.message}</span>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="agency-nit">NIT</Label>
              <Input
                id="agency-nit"
                placeholder="900123456-7"
                aria-invalid={Boolean(errors.nit)}
                {...register('nit')}
              />
              {errors.nit && <span className="text-xs text-destructive">{errors.nit.message}</span>}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="agency-phone">Teléfono</Label>
              <Input
                id="agency-phone"
                type="tel"
                placeholder="601 123 4567"
                aria-invalid={Boolean(errors.phone)}
                {...register('phone')}
              />
              {errors.phone && (
                <span className="text-xs text-destructive">{errors.phone.message}</span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="agency-address">Dirección</Label>
            <Input
              id="agency-address"
              placeholder="Calle 100 # 15-20, Bogotá"
              aria-invalid={Boolean(errors.address)}
              {...register('address')}
            />
            {errors.address && (
              <span className="text-xs text-destructive">{errors.address.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="agency-logo">URL del logo</Label>
            <Input
              id="agency-logo"
              type="url"
              placeholder="https://..."
              aria-invalid={Boolean(errors.logoUrl)}
              {...register('logoUrl')}
            />
            {errors.logoUrl && (
              <span className="text-xs text-destructive">{errors.logoUrl.message}</span>
            )}
          </div>

          <Button type="submit" disabled={isSubmitting} className="sm:self-start">
            {mode === 'create'
              ? isSubmitting
                ? 'Creando...'
                : 'Crear inmobiliaria'
              : isSubmitting
                ? 'Guardando...'
                : 'Guardar cambios'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default AgencyForm;
