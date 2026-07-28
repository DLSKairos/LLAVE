import { useProperty } from '@/services/property.service';

interface MaintenancePropertyCellProps {
  propertyId: string;
}

/**
 * `GET /api/maintenance` (listado global) no incluye el inmueble
 * relacionado, así que la lista resuelve el nombre por id con la misma
 * caché de `useProperty` que ya usa el detalle del inmueble — mismo patrón
 * que `ContractPropertyCell`.
 */
function MaintenancePropertyCell({ propertyId }: MaintenancePropertyCellProps): JSX.Element {
  const { data: property, isLoading } = useProperty(propertyId);

  if (isLoading) {
    return <span className="text-muted-foreground">Cargando...</span>;
  }

  return <span>{property?.name ?? 'Inmueble no disponible'}</span>;
}

export default MaintenancePropertyCell;
