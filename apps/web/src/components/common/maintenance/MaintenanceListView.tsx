import {
  MAINTENANCE_STATUS,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_URGENCY,
  MAINTENANCE_URGENCY_LABELS,
  type MaintenanceStatus,
  type MaintenanceUrgency,
} from '@llave/shared';
import { Plus, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import QueryErrorState from '@/components/common/QueryErrorState';
import MaintenanceReportCard from '@/components/common/maintenance/MaintenanceReportCard';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { useProperties } from '@/services/property.service';
import { useMaintenanceByProperty, useMaintenanceRequests } from '@/services/maintenance.service';

const ALL_VALUE = 'ALL';
const PAGE_SIZE = 10;
const MAX_PROPERTIES_LOOKUP = 200;

interface MaintenanceListViewProps {
  /** `/landlord`, `/tenant` o `/agency`, según el rol de quien esté viendo el listado. */
  basePath: string;
  /** Cuando se usa dentro de la tab "Mantenimiento" del detalle de inmueble: fija el inmueble y oculta su selector. */
  propertyId?: string;
  /** Muestra el selector de inmueble (landlord/agencia, sección 8.2/8.4) además de los filtros de estado/urgencia. */
  showPropertyFilter?: boolean;
}

/**
 * `/landlord/maintenance`, `/tenant/maintenance` y `/agency/maintenance`
 * (sección 8.2/8.3/8.4, Bloque 10), y también la tab "Mantenimiento" del
 * detalle de inmueble (con `propertyId` fijo). Filtros de estado y urgencia
 * siempre disponibles; el filtro de inmueble es opcional y solo tiene
 * sentido cuando la lista no está ya limitada a un inmueble puntual.
 */
function MaintenanceListView({
  basePath,
  propertyId,
  showPropertyFilter = false,
}: MaintenanceListViewProps): JSX.Element {
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<MaintenanceStatus | undefined>(undefined);
  const [urgency, setUrgency] = useState<MaintenanceUrgency | undefined>(undefined);
  const [page, setPage] = useState(1);

  const effectivePropertyId = propertyId ?? selectedPropertyId;
  const filters = { status, urgency, page, limit: PAGE_SIZE };

  const byPropertyQuery = useMaintenanceByProperty(effectivePropertyId, filters);
  const allQuery = useMaintenanceRequests(filters);
  const { data, isLoading, isError, refetch } = effectivePropertyId ? byPropertyQuery : allQuery;

  const newReportPath = effectivePropertyId
    ? `${basePath}/maintenance/new?propertyId=${effectivePropertyId}`
    : `${basePath}/maintenance/new`;

  return (
    <div className="flex flex-col gap-6">
      {!propertyId && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold">Mantenimiento</h1>
            <p className="text-sm text-muted-foreground">
              Reportes de daños y su análisis automático con inteligencia artificial.
            </p>
          </div>
          <Button asChild>
            <Link to={newReportPath}>
              <Plus className="size-4" aria-hidden="true" />
              Reportar daño
            </Link>
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {showPropertyFilter && (
          <MaintenancePropertyFilter
            value={selectedPropertyId}
            onChange={(next) => {
              setSelectedPropertyId(next);
              setPage(1);
            }}
          />
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">Estado</label>
          <Select
            value={status ?? ALL_VALUE}
            onValueChange={(next) => {
              setStatus(next === ALL_VALUE ? undefined : (next as MaintenanceStatus));
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por estado" className="sm:w-48">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>Todos los estados</SelectItem>
              {Object.values(MAINTENANCE_STATUS).map((value) => (
                <SelectItem key={value} value={value}>
                  {MAINTENANCE_STATUS_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">Urgencia</label>
          <Select
            value={urgency ?? ALL_VALUE}
            onValueChange={(next) => {
              setUrgency(next === ALL_VALUE ? undefined : (next as MaintenanceUrgency));
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por urgencia" className="sm:w-48">
              <SelectValue placeholder="Urgencia" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>Todas las urgencias</SelectItem>
              {Object.values(MAINTENANCE_URGENCY).map((value) => (
                <SelectItem key={value} value={value}>
                  {MAINTENANCE_URGENCY_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {propertyId && (
          <Button asChild size="sm" className="sm:ml-auto">
            <Link to={newReportPath}>
              <Plus className="size-4" aria-hidden="true" />
              Reportar daño
            </Link>
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div
            role="status"
            aria-label="Cargando reportes de mantenimiento"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </div>
      ) : isError ? (
        <QueryErrorState
          message="No pudimos cargar los reportes de mantenimiento."
          onRetry={() => void refetch()}
        />
      ) : data && data.items.length > 0 ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            {data.items.map((request) => (
              <MaintenanceReportCard
                key={request.id}
                request={request}
                basePath={basePath}
                showProperty={!effectivePropertyId}
              />
            ))}
          </div>
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            itemsLabel={data.total === 1 ? 'reporte' : 'reportes'}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon={<Wrench className="size-6" aria-hidden="true" />}
          title="Sin reportes de mantenimiento"
          description="Cuando reportes un daño, aparecerá aquí con su análisis de la IA."
          action={
            <Button asChild>
              <Link to={newReportPath}>
                <Plus className="size-4" aria-hidden="true" />
                Reportar daño
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
}

interface MaintenancePropertyFilterProps {
  value: string | undefined;
  onChange: (propertyId: string | undefined) => void;
}

/** Selector de inmueble del listado global de landlord/agencia (sección 8.2/8.4) — aislado para no pedir `GET /api/properties` cuando no aplica (p.ej. arrendatario). */
function MaintenancePropertyFilter({
  value,
  onChange,
}: MaintenancePropertyFilterProps): JSX.Element {
  const { data } = useProperties({ limit: MAX_PROPERTIES_LOOKUP });
  const properties = data?.items ?? [];

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-muted-foreground">Inmueble</label>
      <Select
        value={value ?? ALL_VALUE}
        onValueChange={(next) => onChange(next === ALL_VALUE ? undefined : next)}
      >
        <SelectTrigger aria-label="Filtrar por inmueble" className="sm:w-56">
          <SelectValue placeholder="Todos los inmuebles" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>Todos los inmuebles</SelectItem>
          {properties.map((property) => (
            <SelectItem key={property.id} value={property.id}>
              {property.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default MaintenanceListView;
