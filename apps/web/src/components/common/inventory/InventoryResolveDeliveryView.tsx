import { INVENTORY_TYPE } from '@llave/shared';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api';
import { useCreateInventory, useInventoriesByContract } from '@/services/inventory.service';

interface InventoryResolveDeliveryViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté creando el acta. */
  basePath: string;
}

/**
 * `/landlord/inventory/new/:contractId` (y su espejo en `/agency`, sección
 * 8.2, Bloque 6): si el contrato ya tiene un acta de entrega, redirige a su
 * detalle; si no, la crea automáticamente y redirige. Esta ruta nunca
 * muestra el editor de ítems directamente — ese vive en
 * `/inventory/:id` (`InventoryDetailView`).
 */
function InventoryResolveDeliveryView({
  basePath,
}: InventoryResolveDeliveryViewProps): JSX.Element {
  const { contractId } = useParams<{ contractId: string }>();
  const { data: inventories, isLoading, isError } = useInventoriesByContract(contractId);
  const createInventoryMutation = useCreateInventory();
  const hasAttemptedCreate = useRef(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const existingDelivery = inventories?.find((item) => item.type === INVENTORY_TYPE.DELIVERY);

  useEffect(() => {
    if (!contractId || isLoading || existingDelivery || hasAttemptedCreate.current) return;

    hasAttemptedCreate.current = true;
    createInventoryMutation.mutate(
      { contractId, type: INVENTORY_TYPE.DELIVERY },
      {
        onError: (error) => {
          setCreateError(getApiErrorMessage(error, 'No pudimos crear el acta de entrega.'));
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractId, isLoading, existingDelivery]);

  if (!contractId) {
    return <Navigate to={`${basePath}/contracts`} replace />;
  }

  if (existingDelivery) {
    return <Navigate to={`${basePath}/inventory/${existingDelivery.id}`} replace />;
  }

  if (createInventoryMutation.isSuccess && createInventoryMutation.data) {
    return <Navigate to={`${basePath}/inventory/${createInventoryMutation.data.id}`} replace />;
  }

  if (isError || createError) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="max-w-sm rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {createError ?? 'No pudimos preparar el acta de entrega de este contrato.'}
        </p>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to={`${basePath}/contracts/${contractId}`}>Volver al contrato</Link>
          </Button>
          {createError && (
            <Button
              type="button"
              onClick={() => {
                hasAttemptedCreate.current = false;
                setCreateError(null);
              }}
            >
              Reintentar
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div
        role="status"
        aria-label="Preparando acta de entrega"
        className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
      />
      <p className="text-sm text-muted-foreground">Preparando el acta de entrega...</p>
    </div>
  );
}

export default InventoryResolveDeliveryView;
