import { PAYMENT_STATUS, PAYMENT_STATUS_LABELS, type PaymentStatus } from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const STATUS_VARIANT: Record<PaymentStatus, BadgeProps['variant']> = {
  [PAYMENT_STATUS.PENDING]: 'warning',
  [PAYMENT_STATUS.PAID]: 'success',
  [PAYMENT_STATUS.OVERDUE]: 'destructive',
  [PAYMENT_STATUS.CANCELLED]: 'secondary',
};

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
}

/** Badge de color según el estado del pago: ámbar pendiente, verde pagado, rojo en mora. */
function PaymentStatusBadge({ status }: PaymentStatusBadgeProps): JSX.Element {
  return <Badge variant={STATUS_VARIANT[status]}>{PAYMENT_STATUS_LABELS[status]}</Badge>;
}

export default PaymentStatusBadge;
