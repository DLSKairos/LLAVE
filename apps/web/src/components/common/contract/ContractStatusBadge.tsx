import { CONTRACT_STATUS, CONTRACT_STATUS_LABELS, type ContractStatus } from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const STATUS_VARIANT: Record<ContractStatus, BadgeProps['variant']> = {
  [CONTRACT_STATUS.DRAFT]: 'secondary',
  [CONTRACT_STATUS.SENT]: 'default',
  [CONTRACT_STATUS.SIGNED_BY_TENANT]: 'default',
  [CONTRACT_STATUS.ACTIVE]: 'success',
  [CONTRACT_STATUS.EXPIRING_SOON]: 'warning',
  [CONTRACT_STATUS.EXPIRED]: 'destructive',
  [CONTRACT_STATUS.TERMINATED]: 'destructive',
};

interface ContractStatusBadgeProps {
  status: ContractStatus;
}

/** Badge de color según el estado del contrato (borrador, enviado, activo, etc.). */
function ContractStatusBadge({ status }: ContractStatusBadgeProps): JSX.Element {
  return <Badge variant={STATUS_VARIANT[status]}>{CONTRACT_STATUS_LABELS[status]}</Badge>;
}

export default ContractStatusBadge;
