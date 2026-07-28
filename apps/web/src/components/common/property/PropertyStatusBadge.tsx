import { PROPERTY_STATUS, PROPERTY_STATUS_LABELS, type PropertyStatus } from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const STATUS_VARIANT: Record<PropertyStatus, BadgeProps['variant']> = {
  [PROPERTY_STATUS.AVAILABLE]: 'success',
  [PROPERTY_STATUS.RENTED]: 'default',
  [PROPERTY_STATUS.MAINTENANCE]: 'warning',
};

interface PropertyStatusBadgeProps {
  status: PropertyStatus;
}

/** Badge de color según el estado del inmueble (disponible/arrendado/en mantenimiento). */
function PropertyStatusBadge({ status }: PropertyStatusBadgeProps): JSX.Element {
  return <Badge variant={STATUS_VARIANT[status]}>{PROPERTY_STATUS_LABELS[status]}</Badge>;
}

export default PropertyStatusBadge;
