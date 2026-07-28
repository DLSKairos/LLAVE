import {
  MAINTENANCE_URGENCY,
  MAINTENANCE_URGENCY_LABELS,
  type MaintenanceUrgency,
} from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const URGENCY_VARIANT: Record<MaintenanceUrgency, BadgeProps['variant']> = {
  [MAINTENANCE_URGENCY.LOW]: 'success',
  [MAINTENANCE_URGENCY.MEDIUM]: 'warning',
  [MAINTENANCE_URGENCY.HIGH]: 'destructive',
};

interface MaintenanceUrgencyBadgeProps {
  urgency: MaintenanceUrgency;
}

/** Badge de color según la urgencia: verde baja, ámbar media, rojo alta (sección 8.2/8.3). */
function MaintenanceUrgencyBadge({ urgency }: MaintenanceUrgencyBadgeProps): JSX.Element {
  return <Badge variant={URGENCY_VARIANT[urgency]}>{MAINTENANCE_URGENCY_LABELS[urgency]}</Badge>;
}

export default MaintenanceUrgencyBadge;
