import { ClipboardList } from 'lucide-react';
import EmptyState from '@/components/common/EmptyState';
import InventoryListPanel from '@/components/common/inventory/InventoryListPanel';
import { useContracts } from '@/services/contract.service';

const MAX_CONTRACTS_LOOKUP = 100;

interface PropertyInventoryTabProps {
  propertyId: string;
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el inmueble. */
  basePath: string;
}

/**
 * Tab "Inventario" del detalle de inmueble: muestra las actas del contrato
 * más reciente de este inmueble, o un mensaje si todavía no tiene contrato
 * (mismo criterio de búsqueda que `PropertyContractTab`, ya que
 * `GET /api/contracts` no filtra por `propertyId`).
 */
function PropertyInventoryTab({ propertyId, basePath }: PropertyInventoryTabProps): JSX.Element {
  const { data, isLoading } = useContracts({ limit: MAX_CONTRACTS_LOOKUP });
  const contract = data?.items.find((item) => item.propertyId === propertyId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-14">
        <div
          role="status"
          aria-label="Cargando inventario"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (!contract) {
    return (
      <EmptyState
        icon={<ClipboardList className="size-6" aria-hidden="true" />}
        title="Sin contrato"
        description="Este inmueble necesita un contrato activo antes de poder crear actas de inventario."
      />
    );
  }

  return <InventoryListPanel contract={contract} basePath={basePath} viewerRole="landlord" />;
}

export default PropertyInventoryTab;
