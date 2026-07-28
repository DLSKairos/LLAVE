import { Droplets, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import ServiceBillsTable from '@/components/common/service-bill/ServiceBillsTable';
import { Button } from '@/components/ui/Button';
import { useServiceBillsByProperty } from '@/services/service-bill.service';

const PAGE_SIZE = 10;

interface PropertyServiceBillsTabProps {
  propertyId: string;
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el inmueble. */
  basePath: string;
}

/** Tab "Servicios" del detalle de inmueble (sección 8.2/8.4, Bloque 9): recibos de servicios de este inmueble. */
function PropertyServiceBillsTab({
  propertyId,
  basePath,
}: PropertyServiceBillsTabProps): JSX.Element {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useServiceBillsByProperty(propertyId, {
    page,
    limit: PAGE_SIZE,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-14">
        <div
          role="status"
          aria-label="Cargando recibos de servicios"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar los recibos de servicios de este inmueble.
      </p>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <EmptyState
        icon={<Droplets className="size-6" aria-hidden="true" />}
        title="Este inmueble no tiene recibos de servicios"
        description="Sube el primer recibo de agua, energía, gas, internet o administración."
        action={
          <Button asChild>
            <Link to={`${basePath}/service-bills/new?propertyId=${propertyId}`}>
              <Plus className="size-4" aria-hidden="true" />
              Subir recibo
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button asChild size="sm">
          <Link to={`${basePath}/service-bills/new?propertyId=${propertyId}`}>
            <Plus className="size-4" aria-hidden="true" />
            Subir recibo
          </Link>
        </Button>
      </div>
      <ServiceBillsTable bills={data.items} basePath={basePath} />
      <Pagination
        page={data.page}
        limit={data.limit}
        total={data.total}
        itemsLabel={data.total === 1 ? 'recibo' : 'recibos'}
        onPageChange={setPage}
      />
    </div>
  );
}

export default PropertyServiceBillsTab;
