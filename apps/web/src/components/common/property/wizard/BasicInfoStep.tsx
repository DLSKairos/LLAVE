import { zodResolver } from '@hookform/resolvers/zod';
import {
  PROPERTY_TYPE,
  PROPERTY_TYPE_LABELS,
  propertyBasicInfoSchema,
  type PropertyBasicInfoInput,
} from '@llave/shared';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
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

interface BasicInfoStepProps {
  defaultValues: PropertyBasicInfoInput;
  onNext: (values: PropertyBasicInfoInput) => void;
}

/** Paso 1 del wizard: información básica del inmueble (nombre, dirección, ciudad, tipo). */
function BasicInfoStep({ defaultValues, onNext }: BasicInfoStepProps): JSX.Element {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PropertyBasicInfoInput>({
    resolver: zodResolver(propertyBasicInfoSchema),
    defaultValues,
  });

  const onSubmit = handleSubmit((values) => onNext(values));
  const type = watch('type');

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="property-name">Nombre del inmueble</Label>
        <Input
          id="property-name"
          placeholder="Apartamento 302, Edificio Los Robles"
          aria-invalid={Boolean(errors.name)}
          {...register('name')}
        />
        {errors.name && <span className="text-xs text-destructive">{errors.name.message}</span>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="property-address">Dirección</Label>
        <Input
          id="property-address"
          placeholder="Calle 45 # 20-10"
          aria-invalid={Boolean(errors.address)}
          {...register('address')}
        />
        {errors.address && (
          <span className="text-xs text-destructive">{errors.address.message}</span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="property-city">Ciudad</Label>
          <Input
            id="property-city"
            placeholder="Bogotá"
            aria-invalid={Boolean(errors.city)}
            {...register('city')}
          />
          {errors.city && <span className="text-xs text-destructive">{errors.city.message}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="property-type">Tipo de inmueble</Label>
          <Select
            value={type}
            onValueChange={(next) =>
              setValue('type', next as typeof type, { shouldValidate: true })
            }
          >
            <SelectTrigger id="property-type" aria-invalid={Boolean(errors.type)}>
              <SelectValue placeholder="Selecciona un tipo" />
            </SelectTrigger>
            <SelectContent>
              {Object.values(PROPERTY_TYPE).map((value) => (
                <SelectItem key={value} value={value}>
                  {PROPERTY_TYPE_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.type && <span className="text-xs text-destructive">{errors.type.message}</span>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="property-description">Descripción (opcional)</Label>
        <Textarea
          id="property-description"
          placeholder="Detalles adicionales del inmueble..."
          {...register('description')}
        />
      </div>

      <Button type="submit" className="sm:self-start">
        Siguiente
      </Button>
    </form>
  );
}

export default BasicInfoStep;
