import type { PropertyMonthPaymentStatus } from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const STATUS_VARIANT: Record<PropertyMonthPaymentStatus, BadgeProps['variant']> = {
  PAID: 'success',
  PENDING: 'warning',
  OVERDUE: 'destructive',
  NONE: 'secondary',
};

const STATUS_LABEL: Record<PropertyMonthPaymentStatus, string> = {
  PAID: 'Al día',
  PENDING: 'Pendiente',
  OVERDUE: 'En mora',
  NONE: 'Sin cobro',
};

interface PropertyMonthPaymentBadgeProps {
  status: PropertyMonthPaymentStatus;
}

/** Badge del estado de pago del mes de un inmueble en el snapshot del dashboard de inmobiliaria (sección 8.4). */
function PropertyMonthPaymentBadge({ status }: PropertyMonthPaymentBadgeProps): JSX.Element {
  return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABEL[status]}</Badge>;
}

export default PropertyMonthPaymentBadge;
