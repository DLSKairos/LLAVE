import {
  MAINTENANCE_RESPONSIBILITY,
  MAINTENANCE_RESPONSIBILITY_LABELS,
  type MaintenanceResponsibility,
} from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const RESPONSIBILITY_VARIANT: Record<MaintenanceResponsibility, BadgeProps['variant']> = {
  [MAINTENANCE_RESPONSIBILITY.TENANT]: 'secondary',
  [MAINTENANCE_RESPONSIBILITY.LANDLORD]: 'default',
  [MAINTENANCE_RESPONSIBILITY.UNCLEAR]: 'outline',
};

interface MaintenanceResponsibilityBadgeProps {
  responsibility: MaintenanceResponsibility;
}

/** Badge de la responsabilidad sugerida por la IA: Arrendatario / Arrendador / Por determinar. */
function MaintenanceResponsibilityBadge({
  responsibility,
}: MaintenanceResponsibilityBadgeProps): JSX.Element {
  return (
    <Badge variant={RESPONSIBILITY_VARIANT[responsibility]}>
      {MAINTENANCE_RESPONSIBILITY_LABELS[responsibility]}
    </Badge>
  );
}

export default MaintenanceResponsibilityBadge;
