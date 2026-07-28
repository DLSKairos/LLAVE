import {
  MAINTENANCE_STATUS_LABELS,
  type MaintenanceRequest,
  type MaintenanceStatus,
} from '@llave/shared';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import FormError from '@/components/common/FormError';
import { getForwardStatuses, getNextSuggestedStatus } from '@/lib/maintenance-status-order';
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
import { useUpdateMaintenanceStatus } from '@/services/maintenance.service';

interface UpdateMaintenanceStatusDialogProps {
  request: MaintenanceRequest;
}

/**
 * Dialog de control total de estado (landlord/staff, sección 8.2/8.4, Bloque
 * 10): estado sugerido preseleccionado, selector con cualquier estado hacia
 * adelante y nota opcional. El backend valida de nuevo la transición (regla
 * absoluta #12); acá solo se ofrecen opciones que ya sabemos válidas.
 */
function UpdateMaintenanceStatusDialog({
  request,
}: UpdateMaintenanceStatusDialogProps): JSX.Element | null {
  const forwardStatuses = getForwardStatuses(request.status);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<MaintenanceStatus | undefined>(
    getNextSuggestedStatus(request.status),
  );
  const [note, setNote] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateStatusMutation = useUpdateMaintenanceStatus();

  if (forwardStatuses.length === 0) {
    return null;
  }

  const handleOpenChange = (next: boolean): void => {
    setOpen(next);
    if (next) {
      setStatus(getNextSuggestedStatus(request.status));
      setNote('');
      setErrorMessage(null);
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (!status) return;
    setErrorMessage(null);
    try {
      await updateStatusMutation.mutateAsync({
        id: request.id,
        dto: { status, note: note.trim() || undefined },
      });
      toast.success('Actualizamos el estado del reporte.');
      setOpen(false);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos actualizar el estado.'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button">
          <RefreshCw className="size-4" aria-hidden="true" />
          Actualizar estado
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Actualizar estado del reporte</DialogTitle>
          <DialogDescription>El estado solo puede avanzar, nunca retroceder.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <FormError message={errorMessage} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="maintenance-status-select">Nuevo estado</Label>
            <Select value={status} onValueChange={(next) => setStatus(next as MaintenanceStatus)}>
              <SelectTrigger id="maintenance-status-select">
                <SelectValue placeholder="Selecciona un estado" />
              </SelectTrigger>
              <SelectContent>
                {forwardStatuses.map((value) => (
                  <SelectItem key={value} value={value}>
                    {MAINTENANCE_STATUS_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="maintenance-status-note">Nota (opcional)</Label>
            <Textarea
              id="maintenance-status-note"
              placeholder="Ej: el técnico visita mañana en la mañana"
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            disabled={!status || updateStatusMutation.isPending}
            onClick={() => void handleSubmit()}
          >
            {updateStatusMutation.isPending ? 'Actualizando...' : 'Actualizar estado'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default UpdateMaintenanceStatusDialog;
