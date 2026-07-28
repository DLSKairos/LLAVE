import {
  MAINTENANCE_STATUS,
  MAINTENANCE_STATUS_LABELS,
  type MaintenanceStatus,
} from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const STATUS_VARIANT: Record<MaintenanceStatus, BadgeProps['variant']> = {
  [MAINTENANCE_STATUS.REPORTED]: 'secondary',
  [MAINTENANCE_STATUS.IN_REVIEW]: 'warning',
  [MAINTENANCE_STATUS.IN_PROGRESS]: 'default',
  [MAINTENANCE_STATUS.SOLVED]: 'success',
};

interface MaintenanceStatusBadgeProps {
  status: MaintenanceStatus;
}

/** Badge de color según el estado del reporte de mantenimiento. */
function MaintenanceStatusBadge({ status }: MaintenanceStatusBadgeProps): JSX.Element {
  return <Badge variant={STATUS_VARIANT[status]}>{MAINTENANCE_STATUS_LABELS[status]}</Badge>;
}

export default MaintenanceStatusBadge;
