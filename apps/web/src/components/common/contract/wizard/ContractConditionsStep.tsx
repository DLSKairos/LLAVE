import { zodResolver } from '@hookform/resolvers/zod';
import { contractConditionsStepSchema, type ContractConditionsStepInput } from '@llave/shared';
import { Controller, useForm } from 'react-hook-form';
import CurrencyInput from '@/components/common/CurrencyInput';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';

interface ContractConditionsStepProps {
  defaultValues: ContractConditionsStepInput;
  isSubmitting: boolean;
  onBack: () => void;
  onNext: (values: ContractConditionsStepInput) => void;
}

/** Paso 3 del wizard de contrato: canon, fechas, depósito y condiciones especiales. */
function ContractConditionsStep({
  defaultValues,
  isSubmitting,
  onBack,
  onNext,
}: ContractConditionsStepProps): JSX.Element {
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<ContractConditionsStepInput>({
    resolver: zodResolver(contractConditionsStepSchema),
    defaultValues,
  });

  const depositRequired = watch('depositRequired');
  const onSubmit = handleSubmit((values) => onNext(values));

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="canon">Canon mensual</Label>
        <Controller
          control={control}
          name="canon"
          render={({ field }) => (
            <CurrencyInput
              id="canon"
              placeholder="1.250.000"
              value={field.value}
              onChange={field.onChange}
              aria-invalid={Boolean(errors.canon)}
            />
          )}
        />
        {errors.canon && <span className="text-xs text-destructive">{errors.canon.message}</span>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="startDate">Fecha de inicio</Label>
          <Input
            id="startDate"
            type="date"
            aria-invalid={Boolean(errors.startDate)}
            {...register('startDate')}
          />
          {errors.startDate && (
            <span className="text-xs text-destructive">{errors.startDate.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="endDate">Fecha de finalización</Label>
          <Input
            id="endDate"
            type="date"
            aria-invalid={Boolean(errors.endDate)}
            {...register('endDate')}
          />
          {errors.endDate && (
            <span className="text-xs text-destructive">{errors.endDate.message}</span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-md border p-3">
        <div>
          <Label htmlFor="depositRequired">¿El contrato requiere depósito?</Label>
          <p className="text-xs text-muted-foreground">
            Se acostumbra un mes de canon como depósito de garantía.
          </p>
        </div>
        <Controller
          control={control}
          name="depositRequired"
          render={({ field }) => (
            <Switch id="depositRequired" checked={field.value} onCheckedChange={field.onChange} />
          )}
        />
      </div>

      {depositRequired && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="depositAmount">Valor del depósito</Label>
          <Controller
            control={control}
            name="depositAmount"
            render={({ field }) => (
              <CurrencyInput
                id="depositAmount"
                placeholder="1.250.000"
                value={field.value}
                onChange={field.onChange}
                aria-invalid={Boolean(errors.depositAmount)}
              />
            )}
          />
          {errors.depositAmount && (
            <span className="text-xs text-destructive">{errors.depositAmount.message}</span>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="specialConditions">Condiciones especiales (opcional)</Label>
        <Textarea
          id="specialConditions"
          placeholder="Ej: se permite una mascota, el inmueble incluye parqueadero..."
          {...register('specialConditions')}
        />
      </div>

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
          Atrás
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Generando contrato...' : 'Siguiente'}
        </Button>
      </div>
    </form>
  );
}

export default ContractConditionsStep;
