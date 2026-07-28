import { zodResolver } from '@hookform/resolvers/zod';
import {
  CONTRACT_STATUS,
  generatePaymentSchema,
  type Contract,
  type ContractStatus,
  type GeneratePaymentInput,
} from '@llave/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { getApiErrorMessage } from '@/lib/api';
import { useContracts } from '@/services/contract.service';
import { useGeneratePayment } from '@/services/payment.service';
import { useProperty } from '@/services/property.service';
import { useUser } from '@/services/user.service';

/** Mismos estados sobre los que el backend permite generar un cobro (`assertBillable`). */
const BILLABLE_STATUSES: readonly ContractStatus[] = [
  CONTRACT_STATUS.ACTIVE,
  CONTRACT_STATUS.EXPIRING_SOON,
];
const MAX_CONTRACTS_LOOKUP = 100;

interface ContractOptionLabelProps {
  contract: Contract;
}

/** `GET /api/contracts` no incluye el inmueble/arrendatario en la lista — se resuelven por id. */
function ContractOptionLabel({ contract }: ContractOptionLabelProps): JSX.Element {
  const { data: property } = useProperty(contract.propertyId);
  const { data: tenant } = useUser(contract.tenantId);

  return (
    <span>
      {property?.name ?? 'Inmueble'} — {tenant?.name ?? 'Arrendatario'}
    </span>
  );
}

interface GeneratePaymentDialogProps {
  /** Contrato preseleccionado, útil cuando el botón se abre desde el detalle de un inmueble/contrato. */
  defaultContractId?: string;
}

/**
 * Modal "Generar cobro" del panel de pagos (sección 8.2/8.4): selecciona un
 * contrato activo/próximo a vencer, período y fecha de vencimiento.
 * Si ya existe un cobro para ese contrato + período, el backend responde
 * 409 y el mensaje se muestra tal cual (`getApiErrorMessage`).
 */
function GeneratePaymentDialog({ defaultContractId }: GeneratePaymentDialogProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: contractsData, isLoading: isLoadingContracts } = useContracts({
    limit: MAX_CONTRACTS_LOOKUP,
  });
  const billableContracts = (contractsData?.items ?? []).filter((contract) =>
    BILLABLE_STATUSES.includes(contract.status),
  );

  const generatePaymentMutation = useGeneratePayment();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GeneratePaymentInput>({
    resolver: zodResolver(generatePaymentSchema),
    defaultValues: { contractId: defaultContractId ?? '', period: '', dueDate: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await generatePaymentMutation.mutateAsync(values);
      toast.success('Cobro generado correctamente.');
      reset();
      setOpen(false);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos generar el cobro. Intenta de nuevo.'));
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
        <Button type="button">
          <Plus className="size-4" aria-hidden="true" />
          Generar cobro
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generar cobro mensual</DialogTitle>
          <DialogDescription>
            Genera el cobro del período indicado para un contrato activo o próximo a vencer. El
            monto siempre es el canon vigente del contrato.
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <FormError message={errorMessage} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="generate-payment-contract">Contrato</Label>
            <Controller
              control={control}
              name="contractId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isLoadingContracts}
                >
                  <SelectTrigger
                    id="generate-payment-contract"
                    aria-invalid={Boolean(errors.contractId)}
                  >
                    <SelectValue
                      placeholder={
                        isLoadingContracts ? 'Cargando contratos...' : 'Selecciona un contrato'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {billableContracts.map((contract) => (
                      <SelectItem key={contract.id} value={contract.id}>
                        <ContractOptionLabel contract={contract} />
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.contractId && (
              <span className="text-xs text-destructive">{errors.contractId.message}</span>
            )}
            {!isLoadingContracts && billableContracts.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No tienes contratos activos o próximos a vencer sobre los que generar un cobro.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="generate-payment-period">Período</Label>
              <Input
                id="generate-payment-period"
                type="month"
                aria-invalid={Boolean(errors.period)}
                {...register('period')}
              />
              {errors.period && (
                <span className="text-xs text-destructive">{errors.period.message}</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="generate-payment-due-date">Fecha de vencimiento</Label>
              <Input
                id="generate-payment-due-date"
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
            <Button type="submit" disabled={isSubmitting || billableContracts.length === 0}>
              {isSubmitting ? 'Generando...' : 'Generar cobro'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default GeneratePaymentDialog;
