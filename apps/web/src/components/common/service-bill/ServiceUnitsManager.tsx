import type { CreateServiceUnitInput } from '@llave/shared';
import { Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import AddServiceUnitDialog from '@/components/common/service-bill/AddServiceUnitDialog';
import { Button } from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api';
import {
  useAddServiceUnit,
  useRemoveServiceUnit,
  useServiceUnits,
} from '@/services/contract.service';

interface ServiceUnitsManagerProps {
  contractId: string;
  /** Nombre de quien ocupa la unidad (arrendatario del contrato), para identificar el grupo en pantalla. */
  tenantLabel: string;
}

/**
 * Gestor de `ServiceUnit` de un contrato (sección 7, Bloque 9): lista de
 * unidades (nombre + personas), con alta/baja. Necesario para que
 * `ServiceBillsService.split` pueda repartir un recibo en el modo
 * `SHARED_PERSONS` — sin al menos una unidad configurada, el backend
 * responde 409 al intentar dividir.
 */
function ServiceUnitsManager({ contractId, tenantLabel }: ServiceUnitsManagerProps): JSX.Element {
  const { data: units, isLoading } = useServiceUnits(contractId);
  const addMutation = useAddServiceUnit();
  const removeMutation = useRemoveServiceUnit();

  const handleAdd = async (values: CreateServiceUnitInput): Promise<void> => {
    await addMutation.mutateAsync({ contractId, dto: values });
    toast.success('Unidad agregada.');
  };

  const handleRemove = async (unitId: string): Promise<void> => {
    try {
      await removeMutation.mutateAsync({ contractId, unitId });
      toast.success('Unidad eliminada.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos eliminar la unidad.'));
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Users className="size-4 text-muted-foreground" aria-hidden="true" />
          {tenantLabel}
        </p>
        <AddServiceUnitDialog onSubmit={handleAdd} />
      </div>

      {isLoading ? (
        <p className="text-xs text-muted-foreground">Cargando unidades...</p>
      ) : !units || units.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Este contrato todavía no tiene unidades configuradas. Agrega al menos una para poder
          dividir el recibo.
        </p>
      ) : (
        <ul className="flex flex-col divide-y">
          {units.map((unit) => (
            <li key={unit.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span>
                <span className="font-medium">{unit.unitName}</span>{' '}
                <span className="text-muted-foreground">
                  · {unit.persons} {unit.persons === 1 ? 'persona' : 'personas'}
                </span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleRemove(unit.id)}
                disabled={removeMutation.isPending}
                aria-label={`Eliminar unidad ${unit.unitName}`}
              >
                <Trash2 className="size-4 text-destructive" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ServiceUnitsManager;
