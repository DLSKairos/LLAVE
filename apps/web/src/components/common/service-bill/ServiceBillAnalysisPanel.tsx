import { zodResolver } from '@hookform/resolvers/zod';
import {
  formatCurrency,
  formatDateLong,
  serviceBillCorrectionSchema,
  type ServiceBillCorrectionInput,
  type ServiceBillWithSplits,
} from '@llave/shared';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import AiDisclaimer from '@/components/common/AiDisclaimer';
import FormError from '@/components/common/FormError';
import CurrencyInput from '@/components/common/CurrencyInput';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { useUpdateServiceBill } from '@/services/service-bill.service';

/** `YYYY-MM-DD` para el `<input type="date">`, a partir de un ISO string. */
function toDateInputValue(isoDate: string): string {
  return isoDate.slice(0, 10);
}

function confidenceVariant(confidence: number): 'success' | 'warning' | 'destructive' {
  if (confidence >= 0.75) return 'success';
  if (confidence >= 0.4) return 'warning';
  return 'destructive';
}

interface ServiceBillAnalysisPanelProps {
  bill: ServiceBillWithSplits;
  /** Deshabilita la edición cuando ya se dividió/notificó y no tiene sentido corregir (decisión de la vista contenedora). */
  readOnly?: boolean;
}

/**
 * Resultado del análisis de IA del recibo, editable (sección 8.2, Bloque 9):
 * datos detectados (empresa, monto, vencimiento, período) con su badge de
 * confianza, el disclaimer obligatorio de IA (regla absoluta #8) y un
 * formulario para corregir los datos oficiales antes de dividir el recibo.
 * Si el backend responde 409 (ya notificado), se muestra tal cual.
 */
function ServiceBillAnalysisPanel({
  bill,
  readOnly = false,
}: ServiceBillAnalysisPanelProps): JSX.Element {
  const updateMutation = useUpdateServiceBill();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ServiceBillCorrectionInput>({
    resolver: zodResolver(serviceBillCorrectionSchema),
    defaultValues: {
      totalAmount: bill.totalAmount,
      dueDate: toDateInputValue(bill.dueDate),
      billingPeriod: bill.billingPeriod,
    },
  });

  // Si la caché se actualiza desde afuera (p.ej. tras dividir), sincroniza los valores por defecto.
  useEffect(() => {
    reset({
      totalAmount: bill.totalAmount,
      dueDate: toDateInputValue(bill.dueDate),
      billingPeriod: bill.billingPeriod,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bill.id, bill.totalAmount, bill.dueDate, bill.billingPeriod]);

  const hasAiAnalysis =
    bill.aiCompany !== null && bill.aiAmount !== null && bill.aiConfidence !== null;

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await updateMutation.mutateAsync({
        id: bill.id,
        dto: {
          totalAmount: values.totalAmount,
          dueDate: values.dueDate,
          billingPeriod: values.billingPeriod,
        },
      });
      toast.success('Corregimos los datos del recibo.');
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos guardar las correcciones.'));
    }
  });

  return (
    <div className="flex flex-col gap-4">
      {hasAiAnalysis ? (
        <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Datos detectados por la IA</p>
            {bill.aiConfidence !== null && (
              <Badge variant={confidenceVariant(bill.aiConfidence)}>
                Confianza {Math.round(bill.aiConfidence * 100)}%
              </Badge>
            )}
          </div>
          <dl className="grid gap-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">Empresa</dt>
              <dd className="font-medium">{bill.aiCompany ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Monto</dt>
              <dd className="font-medium">
                {bill.aiAmount !== null ? formatCurrency(bill.aiAmount) : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Vencimiento</dt>
              <dd className="font-medium">
                {bill.aiDueDate ? formatDateLong(bill.aiDueDate) : '—'}
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          No pudimos analizar este recibo automáticamente. Ingresa los datos manualmente abajo.
        </p>
      )}

      <AiDisclaimer />

      {readOnly ? (
        <p className="rounded-md border border-input bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
          Ya se notificó la división de este recibo a los arrendatarios, así que sus datos no se
          pueden corregir.
        </p>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <FormError message={errorMessage} />

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="service-bill-amount">Monto total</Label>
              <Controller
                control={control}
                name="totalAmount"
                render={({ field }) => (
                  <CurrencyInput
                    id="service-bill-amount"
                    value={field.value}
                    onChange={(next) => field.onChange(next)}
                    aria-invalid={Boolean(errors.totalAmount)}
                  />
                )}
              />
              {errors.totalAmount && (
                <span className="text-xs text-destructive">{errors.totalAmount.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="service-bill-due-date">Fecha de vencimiento</Label>
              <Input
                id="service-bill-due-date"
                type="date"
                aria-invalid={Boolean(errors.dueDate)}
                {...register('dueDate')}
              />
              {errors.dueDate && (
                <span className="text-xs text-destructive">{errors.dueDate.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="service-bill-period">Período</Label>
              <Input
                id="service-bill-period"
                type="month"
                aria-invalid={Boolean(errors.billingPeriod)}
                {...register('billingPeriod')}
              />
              {errors.billingPeriod && (
                <span className="text-xs text-destructive">{errors.billingPeriod.message}</span>
              )}
            </div>
          </div>

          <Button type="submit" className="sm:self-start" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? 'Guardando...' : 'Guardar correcciones'}
          </Button>
        </form>
      )}
    </div>
  );
}

export default ServiceBillAnalysisPanel;
