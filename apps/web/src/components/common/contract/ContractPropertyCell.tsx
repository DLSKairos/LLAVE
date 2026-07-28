import { useProperty } from '@/services/property.service';

interface ContractPropertyCellProps {
  propertyId: string;
}

/**
 * `GET /api/contracts` no incluye el inmueble relacionado (solo el detalle
 * lo trae), así que la lista resuelve el nombre por id con la misma caché
 * de `useProperty` que ya usa el detalle del inmueble.
 */
function ContractPropertyCell({ propertyId }: ContractPropertyCellProps): JSX.Element {
  const { data: property, isLoading } = useProperty(propertyId);

  if (isLoading) {
    return <span className="text-muted-foreground">Cargando...</span>;
  }

  return <span className="font-medium">{property?.name ?? 'Inmueble no disponible'}</span>;
}

export default ContractPropertyCell;
