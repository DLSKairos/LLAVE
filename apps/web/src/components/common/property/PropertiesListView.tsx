import type { UserPublic } from '@llave/shared';
import { Building2, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Pagination from '@/components/common/Pagination';
import PropertyCard from '@/components/common/property/PropertyCard';
import PropertyFilters, {
  type PropertyFiltersValue,
} from '@/components/common/property/PropertyFilters';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { useProperties } from '@/services/property.service';
import EmptyState from '@/components/common/EmptyState';
import QueryErrorState from '@/components/common/QueryErrorState';

const PAGE_SIZE = 12;
/**
 * `GET /api/properties` (`ListPropertiesQueryDto`) no soporta filtrar por
 * agente/arrendador — solo por `type`, `status` y `city` (sección 8.4:
 * "mismas vistas del arrendador con filtro adicional por agente"). En vez de
 * tocar el backend para un filtro exclusivo de la UI de inmobiliaria, se
 * trae una página "grande" (sin filtro de agente) y se filtra/pagina del
 * lado del cliente por `property.landlordId` — mismo patrón ya usado en
 * `PaymentsManagementView` para el filtro por inmueble. Límite: si una
 * agencia llega a tener más de `AGENT_FILTER_LOOKUP_LIMIT` inmuebles en
 * total, el filtro por agente solo vería los primeros — volumen no
 * esperado para el alcance actual del producto.
 */
const AGENT_FILTER_LOOKUP_LIMIT = 300;
const ALL_AGENTS_VALUE = 'ALL';

interface PropertiesListViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté viendo la lista. */
  basePath: string;
  /**
   * Agentes de la agencia. Si se define (solo en `/agency/properties`),
   * habilita el filtro adicional "Agente" y activa el modo de
   * filtrado/paginación del lado del cliente descrito arriba.
   */
  agents?: UserPublic[];
}

/**
 * Lista de inmuebles (sección 8.2 y 8.4): grid de cards con filtros y
 * paginación. Se comparte entre arrendador e inmobiliaria — solo cambia el
 * prefijo de las rutas (`basePath`) y, para la inmobiliaria, el filtro
 * adicional por agente (`agents`).
 */
function PropertiesListView({ basePath, agents }: PropertiesListViewProps): JSX.Element {
  const hasAgentFilter = Boolean(agents);
  const [filters, setFilters] = useState<PropertyFiltersValue & { page: number }>({ page: 1 });
  const [agentId, setAgentId] = useState<string | undefined>(undefined);

  const handleFiltersChange = (partial: PropertyFiltersValue): void => {
    setFilters((prev) => ({ ...prev, ...partial, page: 1 }));
  };

  const handleAgentChange = (nextAgentId: string | undefined): void => {
    setAgentId(nextAgentId);
    setFilters((prev) => ({ ...prev, page: 1 }));
  };

  const { type, status, city, page } = filters;

  const { data, isLoading, isError, refetch } = useProperties(
    hasAgentFilter
      ? { type, status, city, limit: AGENT_FILTER_LOOKUP_LIMIT }
      : { type, status, city, page, limit: PAGE_SIZE },
  );

  const filteredItems = useMemo(() => {
    const items = data?.items ?? [];
    if (!hasAgentFilter || !agentId) return items;
    return items.filter((property) => property.landlordId === agentId);
  }, [data, agentId, hasAgentFilter]);

  const pagedItems = hasAgentFilter
    ? filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : (data?.items ?? []);
  const totalItems = hasAgentFilter ? filteredItems.length : (data?.total ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Inmuebles</h1>
          <p className="text-sm text-muted-foreground">
            Gestiona todos los inmuebles que administras desde un solo lugar.
          </p>
        </div>
        <Button asChild>
          <Link to={`${basePath}/properties/new`}>
            <Plus className="size-4" aria-hidden="true" />
            Agregar inmueble
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <PropertyFilters value={filters} onChange={handleFiltersChange} />
        </div>
        {agents && (
          <div className="flex flex-col gap-1.5 sm:w-56">
            <label
              className="text-xs font-medium text-muted-foreground"
              htmlFor="properties-agent-filter"
            >
              Agente
            </label>
            <Select
              value={agentId ?? ALL_AGENTS_VALUE}
              onValueChange={(next) =>
                handleAgentChange(next === ALL_AGENTS_VALUE ? undefined : next)
              }
            >
              <SelectTrigger id="properties-agent-filter" aria-label="Filtrar por agente">
                <SelectValue placeholder="Todos los agentes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_AGENTS_VALUE}>Todos los agentes</SelectItem>
                {agents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id}>
                    {agent.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div
            role="status"
            aria-label="Cargando inmuebles"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </div>
      ) : isError ? (
        <QueryErrorState
          message="No pudimos cargar tus inmuebles."
          onRetry={() => void refetch()}
        />
      ) : pagedItems.length > 0 ? (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pagedItems.map((property) => (
              <PropertyCard key={property.id} property={property} basePath={basePath} />
            ))}
          </div>
          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={totalItems}
            itemsLabel={totalItems === 1 ? 'inmueble' : 'inmuebles'}
            onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
          />
        </div>
      ) : (
        <EmptyState
          icon={<Building2 className="size-6" aria-hidden="true" />}
          title={
            agentId ? 'Este agente no tiene inmuebles asignados' : 'Todavía no tienes inmuebles'
          }
          description={
            agentId
              ? 'Prueba con otro agente o quita el filtro para ver todos los inmuebles.'
              : 'Agrega tu primer inmueble para empezar a gestionar contratos, pagos y mantenimiento.'
          }
          action={
            agentId ? undefined : (
              <Button asChild>
                <Link to={`${basePath}/properties/new`}>
                  <Plus className="size-4" aria-hidden="true" />
                  Agregar inmueble
                </Link>
              </Button>
            )
          }
        />
      )}
    </div>
  );
}

export default PropertiesListView;
