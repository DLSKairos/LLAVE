import { zodResolver } from '@hookform/resolvers/zod';
import { createServiceUnitSchema, type CreateServiceUnitInput } from '@llave/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';

interface AddServiceUnitDialogProps {
  onSubmit: (values: CreateServiceUnitInput) => Promise<void>;
}

/**
 * Modal "Agregar unidad" del gestor de unidades de servicio de un contrato
 * (sección 7, Bloque 9): nombre de la unidad (p.ej. "Habitación 2") y número
 * de personas que la ocupan, usadas para el reparto proporcional del modo
 * `SHARED_PERSONS`.
 */
function AddServiceUnitDialog({ onSubmit }: AddServiceUnitDialogProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateServiceUnitInput>({
    resolver: zodResolver(createServiceUnitSchema),
    defaultValues: { unitName: '', persons: 1 },
  });

  const onFormSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await onSubmit(values);
      reset();
      setOpen(false);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos agregar la unidad. Intenta de nuevo.'));
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          reset();
          setErrorMessage(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Plus className="size-4" aria-hidden="true" />
          Agregar unidad
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Agregar unidad de servicio</DialogTitle>
          <DialogDescription>
            Registra una unidad (p.ej. una habitación) y el número de personas que la ocupan, para
            repartir el recibo proporcionalmente.
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onFormSubmit} noValidate>
          <FormError message={errorMessage} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="service-unit-name">Nombre de la unidad</Label>
            <Input
              id="service-unit-name"
              placeholder="p.ej. Habitación 2"
              aria-invalid={Boolean(errors.unitName)}
              {...register('unitName')}
            />
            {errors.unitName && (
              <span className="text-xs text-destructive">{errors.unitName.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5 sm:max-w-[10rem]">
            <Label htmlFor="service-unit-persons">Número de personas</Label>
            <Input
              id="service-unit-persons"
              type="number"
              min={1}
              aria-invalid={Boolean(errors.persons)}
              {...register('persons', { valueAsNumber: true })}
            />
            {errors.persons && (
              <span className="text-xs text-destructive">{errors.persons.message}</span>
            )}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando...' : 'Agregar unidad'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddServiceUnitDialog;
