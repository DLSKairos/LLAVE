import { zodResolver } from '@hookform/resolvers/zod';
import {
  SERVICE_MODE,
  SERVICE_MODE_LABELS,
  propertyServiceConfigSchema,
  type PropertyServiceConfigInput,
  type ServiceMode,
} from '@llave/shared';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { cn } from '@/lib/utils';

const SERVICE_MODE_DESCRIPTIONS: Record<ServiceMode, string> = {
  [SERVICE_MODE.SINGLE]:
    'Ideal para una casa o apartamento con un solo arrendatario: se genera un único recibo de servicios para todo el inmueble.',
  [SERVICE_MODE.INDEPENDENT]:
    'Para inmuebles con varias unidades independientes (p.ej. apartaestudios): cada unidad recibe y paga su propio recibo de servicios.',
  [SERVICE_MODE.SHARED_PERSONS]:
    'Para inmuebles compartidos por varias personas (p.ej. habitaciones): un solo recibo se divide proporcionalmente según el número de personas de cada unidad.',
};

interface ServiceConfigStepProps {
  defaultValues: PropertyServiceConfigInput;
  onBack: () => void;
  onNext: (values: PropertyServiceConfigInput) => void;
}

/** Paso 3 del wizard: modo de servicios y número de unidades. */
function ServiceConfigStep({ defaultValues, onBack, onNext }: ServiceConfigStepProps): JSX.Element {
  const {
    handleSubmit,
    watch,
    setValue,
    register,
    formState: { errors },
  } = useForm<PropertyServiceConfigInput>({
    resolver: zodResolver(propertyServiceConfigSchema),
    defaultValues,
  });

  const serviceMode = watch('serviceMode');
  const isSingle = serviceMode === SERVICE_MODE.SINGLE;

  const onSubmit = handleSubmit((values) =>
    onNext({ ...values, serviceUnits: isSingle ? 1 : values.serviceUnits }),
  );

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <div className="flex flex-col gap-2">
        <Label id="service-mode-label">Modo de servicios públicos</Label>
        <div role="radiogroup" aria-labelledby="service-mode-label" className="grid gap-3">
          {Object.values(SERVICE_MODE).map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              onClick={() => setValue('serviceMode', mode, { shouldValidate: true })}
              className={cn(
                'flex flex-col gap-1 rounded-lg border p-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                serviceMode === mode
                  ? 'border-primary bg-primary/5'
                  : 'border-input hover:bg-accent/50',
              )}
              aria-checked={serviceMode === mode}
            >
              <span className="text-sm font-semibold">{SERVICE_MODE_LABELS[mode]}</span>
              <span className="text-xs text-muted-foreground">
                {SERVICE_MODE_DESCRIPTIONS[mode]}
              </span>
            </button>
          ))}
        </div>
        {errors.serviceMode && (
          <span className="text-xs text-destructive">{errors.serviceMode.message}</span>
        )}
      </div>

      {!isSingle && (
        <div className="flex flex-col gap-1.5 sm:max-w-[12rem]">
          <Label htmlFor="service-units">Número de unidades</Label>
          <Input
            id="service-units"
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

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Atrás
        </Button>
        <Button type="submit">Siguiente</Button>
      </div>
    </form>
  );
}

export default ServiceConfigStep;
