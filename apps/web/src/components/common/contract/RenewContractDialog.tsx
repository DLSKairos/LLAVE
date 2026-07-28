import { formatCurrency, type Contract, type RenewContractPayload } from '@llave/shared';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import CurrencyInput from '@/components/common/CurrencyInput';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { useRenewContract } from '@/services/contract.service';
import { cn } from '@/lib/utils';

type RenewalOption = 'ipc' | 'keep' | 'manual';

interface RenewContractDialogProps {
  contract: Pick<Contract, 'id' | 'canon'>;
  /** Se dispara con el id del nuevo contrato DRAFT tras una renovación exitosa. */
  onRenewed: (newContractId: string) => void;
}

/**
 * Dialog de renovación con IPC (Bloque 11, reemplaza la confirmación simple
 * previa): explica el reajuste según la Ley 820 de 2003 y ofrece 3 opciones
 * mutuamente excluyentes para el canon del nuevo contrato en borrador.
 */
function RenewContractDialog({ contract, onRenewed }: RenewContractDialogProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [option, setOption] = useState<RenewalOption>('ipc');
  const [manualCanon, setManualCanon] = useState<number | undefined>(undefined);

  const renewContractMutation = useRenewContract();

  const handleOpenChange = (nextOpen: boolean): void => {
    setOpen(nextOpen);
    if (nextOpen) {
      setOption('ipc');
      setManualCanon(undefined);
    }
  };

  const isManualInvalid = option === 'manual' && (!manualCanon || manualCanon <= 0);

  const handleSubmit = async (): Promise<void> => {
    if (isManualInvalid) return;

    const dto: RenewContractPayload =
      option === 'keep' ? { applyIpc: false } : option === 'manual' ? { canon: manualCanon } : {};

    try {
      const result = await renewContractMutation.mutateAsync({ id: contract.id, dto });
      setOpen(false);
      if (result.warning) {
        toast.warning(result.warning, { duration: 12000 });
      }
      toast.success('Se creó un nuevo contrato en borrador para la renovación.');
      onRenewed(result.contract.id);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos iniciar la renovación del contrato.'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <RefreshCw className="size-4" aria-hidden="true" />
          Renovar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Renovar contrato</DialogTitle>
          <DialogDescription>
            Crearemos un nuevo contrato en borrador que inicia cuando termina este. Podrás editarlo
            antes de enviarlo a firma.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 text-sm">
          <div className="rounded-md border bg-muted/40 px-3 py-2">
            <p className="text-xs text-muted-foreground">Canon actual</p>
            <p className="font-medium">{formatCurrency(contract.canon)}</p>
          </div>

          <p className="text-xs text-muted-foreground">
            Según la Ley 820 de 2003, el canon puede reajustarse anualmente hasta el 100% del IPC
            del año anterior.
          </p>

          <fieldset className="flex flex-col gap-2" disabled={renewContractMutation.isPending}>
            <legend className="sr-only">Opciones de reajuste del canon</legend>

            <div
              className={cn(
                'rounded-lg border p-3 transition-colors',
                option === 'ipc'
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-input',
              )}
            >
              <button
                type="button"
                role="radio"
                aria-checked={option === 'ipc'}
                onClick={() => setOption('ipc')}
                className="flex w-full flex-col gap-0.5 text-left"
              >
                <span className="text-sm font-medium">Aplicar IPC (recomendado)</span>
                <span className="text-xs text-muted-foreground">
                  El porcentaje se calculará automáticamente al renovar, según el IPC configurado
                  del año anterior.
                </span>
              </button>
            </div>

            <div
              className={cn(
                'rounded-lg border p-3 transition-colors',
                option === 'keep'
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-input',
              )}
            >
              <button
                type="button"
                role="radio"
                aria-checked={option === 'keep'}
                onClick={() => setOption('keep')}
                className="flex w-full flex-col gap-0.5 text-left"
              >
                <span className="text-sm font-medium">Mantener canon actual</span>
                <span className="text-xs text-muted-foreground">
                  El nuevo contrato continúa con {formatCurrency(contract.canon)}, sin ningún
                  ajuste.
                </span>
              </button>
            </div>

            <div
              className={cn(
                'rounded-lg border p-3 transition-colors',
                option === 'manual'
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-input',
              )}
            >
              <button
                type="button"
                role="radio"
                aria-checked={option === 'manual'}
                onClick={() => setOption('manual')}
                className="flex w-full flex-col gap-0.5 text-left"
              >
                <span className="text-sm font-medium">Definir canon manualmente</span>
                <span className="text-xs text-muted-foreground">
                  Escribe el nuevo valor del canon mensual. Si supera el tope del IPC, te
                  avisaremos.
                </span>
              </button>

              {option === 'manual' && (
                <div
                  className="mt-3 flex flex-col gap-1.5"
                  onClick={(event) => event.stopPropagation()}
                >
                  <Label htmlFor="renew-manual-canon">Nuevo canon mensual</Label>
                  <CurrencyInput
                    id="renew-manual-canon"
                    value={manualCanon}
                    onChange={setManualCanon}
                    autoFocus
                  />
                </div>
              )}
            </div>
          </fieldset>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={isManualInvalid || renewContractMutation.isPending}
          >
            {renewContractMutation.isPending ? 'Renovando...' : 'Renovar contrato'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default RenewContractDialog;
