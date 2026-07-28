import {
  SERVICE_BILL_STATUS,
  SERVICE_BILL_STATUS_LABELS,
  type ServiceBillStatus,
} from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const STATUS_VARIANT: Record<ServiceBillStatus, BadgeProps['variant']> = {
  [SERVICE_BILL_STATUS.PENDING]: 'warning',
  [SERVICE_BILL_STATUS.SPLIT]: 'secondary',
  [SERVICE_BILL_STATUS.NOTIFIED]: 'success',
  [SERVICE_BILL_STATUS.PAID]: 'success',
};

interface ServiceBillStatusBadgeProps {
  status: ServiceBillStatus;
}

/** Badge de color según el estado del recibo: ámbar pendiente, gris dividido, verde notificado. */
function ServiceBillStatusBadge({ status }: ServiceBillStatusBadgeProps): JSX.Element {
  return <Badge variant={STATUS_VARIANT[status]}>{SERVICE_BILL_STATUS_LABELS[status]}</Badge>;
}

export default ServiceBillStatusBadge;
