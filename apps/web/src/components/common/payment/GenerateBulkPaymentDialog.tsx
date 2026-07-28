import { zodResolver } from '@hookform/resolvers/zod';
import { generateBulkPaymentSchema, type GenerateBulkPaymentInput } from '@llave/shared';
import { Zap } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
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
import { useGenerateBulkPayments } from '@/services/payment.service';

/**
 * Modal "Generar cobros masivos" — [AGENCY_ADMIN] (sección 8.4). Genera el
 * cobro del período dado para todos los contratos activos/próximos a vencer
 * de la agencia; los que ya tengan cobro de ese período se cuentan como
 * "omitidos" en la respuesta, sin fallar la operación completa.
 */
function GenerateBulkPaymentDialog(): JSX.Element {
  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const generateBulkMutation = useGenerateBulkPayments();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GenerateBulkPaymentInput>({
    resolver: zodResolver(generateBulkPaymentSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      const result = await generateBulkMutation.mutateAsync(values);
      toast.success(
        `Se generaron ${result.created} cobro${result.created === 1 ? '' : 's'}. Se omitieron ${result.skipped} que ya existían para ese período.`,
      );
      reset();
      setOpen(false);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos generar los cobros masivos. Intenta de nuevo.'),
      );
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
        <Button type="button" variant="outline">
          <Zap className="size-4" aria-hidden="true" />
          Generar cobros masivos
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generar cobros masivos</DialogTitle>
          <DialogDescription>
            Genera el cobro del período indicado para todos los contratos activos o próximos a
            vencer de tu inmobiliaria. Los contratos que ya tengan un cobro de ese período se
            omiten.
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <FormError message={errorMessage} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="generate-bulk-period">Período</Label>
              <Input
                id="generate-bulk-period"
                type="month"
                aria-invalid={Boolean(errors.period)}
                {...register('period')}
              />
              {errors.period && (
                <span className="text-xs text-destructive">{errors.period.message}</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="generate-bulk-due-date">Fecha de vencimiento</Label>
              <Input
                id="generate-bulk-due-date"
                type="date"
                aria-invalid={Boolean(errors.dueDate)}
                {...register('dueDate')}
              />
              {errors.dueDate && (
                <span className="text-xs text-destructive">{errors.dueDate.message}</span>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Generando...' : 'Generar cobros'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default GenerateBulkPaymentDialog;
