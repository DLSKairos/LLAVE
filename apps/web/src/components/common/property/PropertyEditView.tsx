import { zodResolver } from '@hookform/resolvers/zod';
import {
  PROPERTY_STATUS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE,
  PROPERTY_TYPE_LABELS,
  SERVICE_MODE,
  SERVICE_MODE_LABELS,
  updatePropertySchema,
  type UpdatePropertyInput,
} from '@llave/shared';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import FormError from '@/components/common/FormError';
import PropertyPhotosManager from '@/components/common/property/PropertyPhotosManager';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { getApiErrorMessage } from '@/lib/api';
import { useProperty, useUpdateProperty } from '@/services/property.service';

const EMPTY_VALUES: UpdatePropertyInput = {
  name: '',
  address: '',
  city: '',
  type: PROPERTY_TYPE.APARTMENT,
  description: '',
  serviceMode: SERVICE_MODE.SINGLE,
  serviceUnits: 1,
  status: PROPERTY_STATUS.AVAILABLE,
};

interface PropertyEditViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté editando el inmueble. */
  basePath: string;
}

/** Edición de un inmueble (sección 8.2): mismos campos del wizard + estado, más gestión de fotos. */
function PropertyEditView({ basePath }: PropertyEditViewProps): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: property, isLoading } = useProperty(id);
  const updatePropertyMutation = useUpdateProperty();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UpdatePropertyInput>({
    resolver: zodResolver(updatePropertySchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (property) {
      reset({
        name: property.name,
        address: property.address,
        city: property.city,
        type: property.type,
        description: property.description ?? '',
        serviceMode: property.serviceMode,
        serviceUnits: property.serviceUnits,
        status: property.status,
      });
    }
  }, [property, reset]);

  const type = watch('type');
  const status = watch('status');
  const serviceMode = watch('serviceMode');
  const isSingle = serviceMode === SERVICE_MODE.SINGLE;

  const onSubmit = handleSubmit(async (values) => {
    if (!id) return;
    setErrorMessage(null);

    try {
      await updatePropertyMutation.mutateAsync({
        id,
        dto: {
          name: values.name,
          address: values.address,
          city: values.city,
          type: values.type,
          description: values.description || undefined,
          serviceMode: values.serviceMode,
          serviceUnits: isSingle ? 1 : values.serviceUnits,
          status: values.status,
        },
      });
      toast.success('Los cambios se guardaron correctamente.');
      navigate(`${basePath}/properties/${id}`);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos actualizar el inmueble. Intenta de nuevo.'),
      );
    }
  });

  if (isLoading || !property) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando inmueble"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Editar inmueble</h1>
        <p className="text-sm text-muted-foreground">Actualiza los datos de "{property.name}".</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
            <FormError message={errorMessage} />

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-name">Nombre del inmueble</Label>
              <Input id="edit-name" aria-invalid={Boolean(errors.name)} {...register('name')} />
              {errors.name && (
                <span className="text-xs text-destructive">{errors.name.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-address">Dirección</Label>
              <Input
                id="edit-address"
                aria-invalid={Boolean(errors.address)}
                {...register('address')}
              />
              {errors.address && (
                <span className="text-xs text-destructive">{errors.address.message}</span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-city">Ciudad</Label>
                <Input id="edit-city" aria-invalid={Boolean(errors.city)} {...register('city')} />
                {errors.city && (
                  <span className="text-xs text-destructive">{errors.city.message}</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-type">Tipo de inmueble</Label>
                <Select
                  value={type}
                  onValueChange={(next) => setValue('type', next as typeof type)}
                >
                  <SelectTrigger id="edit-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(PROPERTY_TYPE).map((value) => (
                      <SelectItem key={value} value={value}>
                        {PROPERTY_TYPE_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-status">Estado</Label>
                <Select
                  value={status}
                  onValueChange={(next) => setValue('status', next as typeof status)}
                >
                  <SelectTrigger id="edit-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(PROPERTY_STATUS).map((value) => (
                      <SelectItem key={value} value={value}>
                        {PROPERTY_STATUS_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-service-mode">Modo de servicios</Label>
                <Select
                  value={serviceMode}
                  onValueChange={(next) => setValue('serviceMode', next as typeof serviceMode)}
                >
                  <SelectTrigger id="edit-service-mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(SERVICE_MODE).map((value) => (
                      <SelectItem key={value} value={value}>
                        {SERVICE_MODE_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {!isSingle && (
              <div className="flex flex-col gap-1.5 sm:max-w-[12rem]">
                <Label htmlFor="edit-service-units">Número de unidades</Label>
                <Input
                  id="edit-service-units"
                  type="number"
                  min={1}
                  aria-invalid={Boolean(errors.serviceUnits)}
                  {...register('serviceUnits', { valueAsNumber: true })}
                />
                {errors.serviceUnits && (
                  <span className="text-xs text-destructive">{errors.serviceUnits.message}</span>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-description">Descripción (opcional)</Label>
              <Textarea id="edit-description" {...register('description')} />
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`${basePath}/properties/${id}`)}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fotos</CardTitle>
        </CardHeader>
        <CardContent>
          <PropertyPhotosManager propertyId={property.id} photos={property.photos} />
        </CardContent>
      </Card>
    </div>
  );
}

export default PropertyEditView;
