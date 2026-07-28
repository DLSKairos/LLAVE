import {
  SERVICE_TYPE,
  SERVICE_TYPE_LABELS,
  SERVICE_BILL_STATUS,
  SERVICE_BILL_STATUS_LABELS,
  type ServiceBillStatus,
  type ServiceType,
} from '@llave/shared';
import { Droplets, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import QueryErrorState from '@/components/common/QueryErrorState';
import ServiceBillsTable from '@/components/common/service-bill/ServiceBillsTable';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { useProperties } from '@/services/property.service';
import { useServiceBillsByProperty } from '@/services/service-bill.service';

const ALL_VALUE = 'ALL';
const PAGE_SIZE = 10;
const MAX_PROPERTIES_LOOKUP = 200;

interface ServiceBillListViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el listado. */
  basePath: string;
}

/**
 * `/landlord/service-bills` y `/agency/service-bills` (sección 8.2, Bloque
 * 9): selector de inmueble obligatorio (el backend solo lista recibos por
 * `propertyId`, sin un endpoint "todos mis recibos"), filtros de tipo/estado
 * y tabla de recibos.
 */
function ServiceBillListView({ basePath }: ServiceBillListViewProps): JSX.Element {
  const [propertyId, setPropertyId] = useState<string | undefined>(undefined);
  const [serviceType, setServiceType] = useState<ServiceType | undefined>(undefined);
  const [status, setStatus] = useState<ServiceBillStatus | undefined>(undefined);
  const [page, setPage] = useState(1);

  const { data: propertiesData, isLoading: isLoadingProperties } = useProperties({
    limit: MAX_PROPERTIES_LOOKUP,
  });
  const properties = propertiesData?.items ?? [];

  const { data, isLoading, isError, refetch } = useServiceBillsByProperty(propertyId, {
    serviceType,
    status,
    page,
    limit: PAGE_SIZE,
  });

  const handlePropertyChange = (next: string): void => {
    setPropertyId(next);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Recibos de servicios</h1>
          <p className="text-sm text-muted-foreground">
            Sube, corrige y divide los recibos de servicios públicos de tus inmuebles.
          </p>
        </div>
        <Button asChild>
          <Link to={`${basePath}/service-bills/new`}>
            <Plus className="size-4" aria-hidden="true" />
            Subir recibo
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1.5">
          <label
            className="text-xs font-medium text-muted-foreground"
            htmlFor="service-bill-property-filter"
          >
            Inmueble
          </label>
          <Select
            value={propertyId ?? ''}
            onValueChange={handlePropertyChange}
            disabled={isLoadingProperties}
          >
            <SelectTrigger id="service-bill-property-filter" className="sm:w-64">
              <SelectValue
                placeholder={
                  isLoadingProperties ? 'Cargando inmuebles...' : 'Selecciona un inmueble'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {properties.map((property) => (
                <SelectItem key={property.id} value={property.id}>
                  {property.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">Tipo de servicio</label>
          <Select
            value={serviceType ?? ALL_VALUE}
            onValueChange={(next) => {
              setServiceType(next === ALL_VALUE ? undefined : (next as ServiceType));
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por tipo de servicio" className="sm:w-48">
              <SelectValue placeholder="Tipo de servicio" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>Todos los tipos</SelectItem>
              {Object.values(SERVICE_TYPE).map((value) => (
                <SelectItem key={value} value={value}>
                  {SERVICE_TYPE_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">Estado</label>
          <Select
            value={status ?? ALL_VALUE}
            onValueChange={(next) => {
              setStatus(next === ALL_VALUE ? undefined : (next as ServiceBillStatus));
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por estado del recibo" className="sm:w-48">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>Todos los estados</SelectItem>
              {Object.values(SERVICE_BILL_STATUS).map((value) => (
                <SelectItem key={value} value={value}>
                  {SERVICE_BILL_STATUS_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {!propertyId ? (
        <EmptyState
          icon={<Droplets className="size-6" aria-hidden="true" />}
          title="Selecciona un inmueble"
          description="Elige un inmueble arriba para ver sus recibos de servicios públicos."
        />
      ) : isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div
            role="status"
            aria-label="Cargando recibos"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </div>
      ) : isError ? (
        <QueryErrorState
          message="No pudimos cargar los recibos de este inmueble."
          onRetry={() => void refetch()}
        />
      ) : data && data.items.length > 0 ? (
        <div className="flex flex-col gap-4">
          <ServiceBillsTable bills={data.items} basePath={basePath} />
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            itemsLabel={data.total === 1 ? 'recibo' : 'recibos'}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon={<Droplets className="size-6" aria-hidden="true" />}
          title="Este inmueble no tiene recibos"
          description="Sube el primer recibo de servicio público de este inmueble."
          action={
            <Button asChild>
              <Link to={`${basePath}/service-bills/new`}>
                <Plus className="size-4" aria-hidden="true" />
                Subir recibo
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
}

export default ServiceBillListView;
