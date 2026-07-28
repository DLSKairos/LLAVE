import {
  formatCurrency,
  formatDateLong,
  INVENTORY_TYPE,
  type InventoryWithItems,
  type SignatureGps,
} from '@llave/shared';
import { ClipboardList, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import EmptyState from '@/components/common/EmptyState';
import InventoryItemsTable from '@/components/common/inventory/InventoryItemsTable';
import InventorySignaturePanel from '@/components/common/inventory/InventorySignaturePanel';
import InventoryTypeBadge from '@/components/common/inventory/InventoryTypeBadge';
import { getApiErrorMessage } from '@/lib/api';
import {
  useCreateInventory,
  useInventoriesByContract,
  useSignInventory,
} from '@/services/inventory.service';

interface InventoryListPanelProps {
  contract: { id: string; landlordId: string; tenantId: string };
  /** `/landlord`, `/agency` o `/tenant`, según el rol de quien esté viendo la lista. */
  basePath: string;
  viewerRole: 'landlord' | 'tenant';
  /** El arrendatario ve los ítems del acta en línea (sección 8.3); el resto ve solo el resumen. */
  showItemsInline?: boolean;
}

function InventoryCard({
  inventory,
  basePath,
  viewerRole,
  showItemsInline,
}: {
  inventory: InventoryWithItems;
  basePath: string;
  viewerRole: 'landlord' | 'tenant';
  showItemsInline: boolean;
}): JSX.Element {
  const signInventoryMutation = useSignInventory();
  const isDelivery = inventory.type === INVENTORY_TYPE.DELIVERY;
  const totalValue = inventory.items.reduce((sum, item) => sum + item.replacementValue, 0);
  const detailPath =
    viewerRole === 'tenant'
      ? `/tenant/inventory/${inventory.id}`
      : `${basePath}/inventory/${inventory.id}`;

  const handleSign = async (payload: {
    signatureSvg: string;
    gps: SignatureGps;
  }): Promise<void> => {
    await signInventoryMutation.mutateAsync({ id: inventory.id, dto: payload });
  };

  const signDisabledReason =
    isDelivery && inventory.items.length === 0
      ? 'El acta de entrega debe tener al menos un ítem antes de firmarse.'
      : undefined;

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <InventoryTypeBadge type={inventory.type} />
            <span className="text-xs text-muted-foreground">
              Creada el {formatDateLong(inventory.createdAt)}
            </span>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to={detailPath}>Ver acta completa</Link>
          </Button>
        </div>

        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{inventory.items.length}</span>{' '}
          {inventory.items.length === 1 ? 'ítem' : 'ítems'} · Valor total de reposición:{' '}
          <span className="font-medium text-foreground">{formatCurrency(totalValue)}</span>
        </p>

        <InventorySignaturePanel
          inventory={inventory}
          viewerRole={viewerRole}
          onSign={handleSign}
          disabledReason={signDisabledReason}
        />

        {showItemsInline && inventory.items.length > 0 && (
          <InventoryItemsTable
            inventoryId={inventory.id}
            items={inventory.items}
            editable={false}
          />
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Lista de actas de inventario de un contrato (sección 8.2/8.3/8.4, Bloque
 * 6): estado de firmas, resumen y acceso al detalle. Para el arrendador/staff
 * incluye los botones de creación de las actas de entrega y devolución.
 * Reutilizada en `ContractDetailView`, la tab "Inventario" de
 * `PropertyDetailView` y `/tenant/contract`.
 */
function InventoryListPanel({
  contract,
  basePath,
  viewerRole,
  showItemsInline = false,
}: InventoryListPanelProps): JSX.Element {
  const navigate = useNavigate();
  const { data: inventories, isLoading, isError } = useInventoriesByContract(contract.id);
  const createInventoryMutation = useCreateInventory();

  const delivery = inventories?.find((item) => item.type === INVENTORY_TYPE.DELIVERY);
  const returnActa = inventories?.find((item) => item.type === INVENTORY_TYPE.RETURN);
  const isDeliveryClosed = Boolean(delivery?.landlordSignedAt && delivery?.tenantSignedAt);

  const handleCreateReturn = async (): Promise<void> => {
    try {
      const created = await createInventoryMutation.mutateAsync({
        contractId: contract.id,
        type: INVENTORY_TYPE.RETURN,
      });
      navigate(`${basePath}/inventory/${created.id}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos crear el acta de devolución.'));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-14">
        <div
          role="status"
          aria-label="Cargando actas de inventario"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar el inventario de este contrato.
      </p>
    );
  }

  const isLandlordSide = viewerRole === 'landlord';

  return (
    <div className="flex flex-col gap-4">
      {isLandlordSide && (
        <div className="flex flex-wrap gap-2">
          {!delivery && (
            <Button asChild>
              <Link to={`${basePath}/inventory/new/${contract.id}`}>
                <Plus className="size-4" aria-hidden="true" />
                Crear acta de entrega
              </Link>
            </Button>
          )}
          {delivery && isDeliveryClosed && !returnActa && (
            <Button
              type="button"
              onClick={() => void handleCreateReturn()}
              disabled={createInventoryMutation.isPending}
            >
              <Plus className="size-4" aria-hidden="true" />
              {createInventoryMutation.isPending ? 'Creando...' : 'Crear acta de devolución'}
            </Button>
          )}
          {delivery && !isDeliveryClosed && !returnActa && (
            <p className="self-center text-xs text-muted-foreground">
              El acta de devolución se habilita cuando ambas partes firmen el acta de entrega.
            </p>
          )}
        </div>
      )}

      {!delivery && !returnActa ? (
        <EmptyState
          icon={<ClipboardList className="size-6" aria-hidden="true" />}
          title={
            isLandlordSide
              ? 'Este contrato no tiene actas de inventario'
              : 'Tu arrendador aún no crea el acta de entrega'
          }
          description={
            isLandlordSide
              ? 'Crea el acta de entrega para registrar el estado del inmueble antes de que el arrendatario se mude.'
              : 'Cuando tu arrendador cree el acta de entrega, la verás aquí para revisarla y firmarla.'
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {delivery && (
            <InventoryCard
              inventory={delivery}
              basePath={basePath}
              viewerRole={viewerRole}
              showItemsInline={showItemsInline}
            />
          )}
          {returnActa && (
            <InventoryCard
              inventory={returnActa}
              basePath={basePath}
              viewerRole={viewerRole}
              showItemsInline={showItemsInline}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default InventoryListPanel;
