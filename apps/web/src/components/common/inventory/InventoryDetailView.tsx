import {
  formatCurrency,
  formatDateLong,
  INVENTORY_TYPE,
  type CreateInventoryItemPayload,
  type SignatureGps,
} from '@llave/shared';
import { ClipboardList, MapPin, PackageOpen } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import EmptyState from '@/components/common/EmptyState';
import InventoryItemFormDialog from '@/components/common/inventory/InventoryItemFormDialog';
import InventoryItemsTable from '@/components/common/inventory/InventoryItemsTable';
import InventorySignaturePanel from '@/components/common/inventory/InventorySignaturePanel';
import InventoryTypeBadge from '@/components/common/inventory/InventoryTypeBadge';
import { getApiErrorMessage } from '@/lib/api';
import {
  useAddInventoryItem,
  useCalculateDepreciation,
  useInventoriesByContract,
  useInventory,
  useSignInventory,
} from '@/services/inventory.service';
import { useContract } from '@/services/contract.service';
import { useUser } from '@/services/user.service';

interface InventoryDetailViewProps {
  /** `/landlord`, `/agency` o `/tenant`, según el rol de quien esté viendo el acta. */
  basePath: string;
  /** Determina qué acciones puede tomar el usuario actual (editar ítems, firmar de un lado u otro). */
  viewerRole: 'landlord' | 'tenant';
}

function LoadingState({ label }: { label: string }): JSX.Element {
  return (
    <div className="flex items-center justify-center py-16">
      <div
        role="status"
        aria-label={label}
        className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
      />
    </div>
  );
}

function ErrorState({ message }: { message: string }): JSX.Element {
  return (
    <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}

/**
 * Detalle de un acta de inventario (sección 8.2, Bloque 6): datos del
 * contrato, estado de firmas, editor de ítems (acta DELIVERY) o tabla
 * comparativa de depreciación (acta RETURN), y firma biométrica. Usada por
 * `/landlord/inventory/:id`, `/agency/inventory/:id` y `/tenant/inventory/:id`.
 */
function InventoryDetailView({ basePath, viewerRole }: InventoryDetailViewProps): JSX.Element {
  const { id } = useParams<{ id: string }>();
  // `POST /:id/calculate-depreciation` devuelve `deliveryDate`/`returnDate` a
  // nivel del acta completa (no por ítem — todos los ítems de una misma
  // entrega comparten el mismo período), así que "meses transcurridos" se
  // muestra como una sola línea de resumen tras calcular, en vez de una
  // columna más en la tabla comparativa. Solo vive en memoria: si la página
  // se recarga después de calcular, los valores por ítem siguen viéndose
  // (quedaron persistidos), pero este resumen de fechas desaparece.
  const [depreciationMeta, setDepreciationMeta] = useState<{
    deliveryDate: string;
    returnDate: string;
  } | null>(null);

  const {
    data: inventory,
    isLoading: isLoadingInventory,
    isError: isInventoryError,
  } = useInventory(id);
  const { data: contract, isLoading: isLoadingContract } = useContract(inventory?.contractId);
  const { data: siblingInventories } = useInventoriesByContract(inventory?.contractId);

  const counterpartId = viewerRole === 'landlord' ? contract?.tenantId : contract?.landlordId;
  const { data: counterpart } = useUser(counterpartId);

  const signInventoryMutation = useSignInventory();
  const addItemMutation = useAddInventoryItem();
  const calculateDepreciationMutation = useCalculateDepreciation();

  if (isLoadingInventory || (inventory && isLoadingContract)) {
    return <LoadingState label="Cargando acta de inventario" />;
  }

  if (isInventoryError || !inventory) {
    return (
      <ErrorState message="No pudimos cargar esta acta de inventario. Puede que no exista o no tengas acceso a ella." />
    );
  }

  if (!contract) {
    return <ErrorState message="No pudimos cargar el contrato asociado a esta acta." />;
  }

  const isDelivery = inventory.type === INVENTORY_TYPE.DELIVERY;
  const isClosed = Boolean(inventory.landlordSignedAt && inventory.tenantSignedAt);
  const canEditItems = viewerRole === 'landlord' && !isClosed;
  const contractLinkTo =
    viewerRole === 'tenant' ? '/tenant/contract' : `${basePath}/contracts/${contract.id}`;

  const deliveryInventory = siblingInventories?.find(
    (item) => item.type === INVENTORY_TYPE.DELIVERY,
  );
  const itemsForReturn = isDelivery ? inventory.items : (deliveryInventory?.items ?? []);
  const displayItems = isDelivery ? inventory.items : itemsForReturn;

  const totalReplacementValue = displayItems.reduce((sum, item) => sum + item.replacementValue, 0);

  const handleSign = async (payload: {
    signatureSvg: string;
    gps: SignatureGps;
  }): Promise<void> => {
    await signInventoryMutation.mutateAsync({ id: inventory.id, dto: payload });
  };

  const handleAddItem = async (values: CreateInventoryItemPayload, photo?: File): Promise<void> => {
    await addItemMutation.mutateAsync({ id: inventory.id, dto: values, photo });
  };

  const handleCalculateDepreciation = async (): Promise<void> => {
    try {
      const result = await calculateDepreciationMutation.mutateAsync(inventory.id);
      setDepreciationMeta({ deliveryDate: result.deliveryDate, returnDate: result.returnDate });
      toast.success('Calculamos la depreciación de los ítems del acta de entrega.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos calcular la depreciación.'));
    }
  };

  const signDisabledReason =
    isDelivery && inventory.items.length === 0
      ? 'El acta de entrega debe tener al menos un ítem antes de firmarse.'
      : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">Acta de {isDelivery ? 'entrega' : 'devolución'}</h1>
          <InventoryTypeBadge type={inventory.type} />
          {isClosed && <Badge variant="success">Firmada por ambas partes</Badge>}
        </div>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          {contract.property.name} — {contract.property.address}, {contract.property.city}
        </p>
        <Link to={contractLinkTo} className="text-sm text-primary hover:underline">
          Ver contrato
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del acta</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">
                {viewerRole === 'landlord' ? 'Arrendatario' : 'Arrendador'}
              </dt>
              <dd className="font-medium">
                {counterpart ? `${counterpart.name} (${counterpart.email})` : 'Cargando...'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Creada el</dt>
              <dd className="font-medium">{formatDateLong(inventory.createdAt)}</dd>
            </div>
            {inventory.notes && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Notas</dt>
                <dd className="font-medium">{inventory.notes}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Firmas</CardTitle>
        </CardHeader>
        <CardContent>
          <InventorySignaturePanel
            inventory={inventory}
            viewerRole={viewerRole}
            onSign={handleSign}
            disabledReason={signDisabledReason}
          />
        </CardContent>
      </Card>

      {isDelivery ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle>Ítems del inmueble</CardTitle>
            {canEditItems && <InventoryItemFormDialog mode="create" onSubmit={handleAddItem} />}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{inventory.items.length}</span>{' '}
              {inventory.items.length === 1 ? 'ítem' : 'ítems'} · Valor total de reposición:{' '}
              <span className="font-medium text-foreground">
                {formatCurrency(totalReplacementValue)}
              </span>
            </p>

            {inventory.items.length === 0 ? (
              <EmptyState
                icon={<PackageOpen className="size-6" aria-hidden="true" />}
                title="Aún no hay ítems registrados"
                description="Agrega cada elemento del inmueble con su condición, foto y valor de reposición."
                action={
                  canEditItems ? (
                    <InventoryItemFormDialog mode="create" onSubmit={handleAddItem} />
                  ) : undefined
                }
              />
            ) : (
              <InventoryItemsTable
                inventoryId={inventory.id}
                items={inventory.items}
                editable={canEditItems}
              />
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle>Comparación de depreciación</CardTitle>
            {viewerRole === 'landlord' && (
              <Button
                type="button"
                onClick={() => void handleCalculateDepreciation()}
                disabled={calculateDepreciationMutation.isPending || itemsForReturn.length === 0}
              >
                {calculateDepreciationMutation.isPending
                  ? 'Calculando...'
                  : 'Calcular depreciación'}
              </Button>
            )}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {depreciationMeta && (
              <p className="text-sm text-muted-foreground">
                Entregado el {formatDateLong(depreciationMeta.deliveryDate)}, devuelto el{' '}
                {formatDateLong(depreciationMeta.returnDate)}.
              </p>
            )}

            {itemsForReturn.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="size-6" aria-hidden="true" />}
                title="No hay ítems de entrega para comparar"
                description="Este contrato no tiene un acta de entrega con ítems registrados."
              />
            ) : (
              <InventoryItemsTable
                inventoryId={deliveryInventory?.id ?? inventory.id}
                items={itemsForReturn}
                editable={false}
                showDepreciation
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default InventoryDetailView;
