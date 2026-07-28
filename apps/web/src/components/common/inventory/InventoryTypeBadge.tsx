import { INVENTORY_TYPE, INVENTORY_TYPE_LABELS, type InventoryType } from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const TYPE_VARIANT: Record<InventoryType, BadgeProps['variant']> = {
  [INVENTORY_TYPE.DELIVERY]: 'default',
  [INVENTORY_TYPE.RETURN]: 'secondary',
};

interface InventoryTypeBadgeProps {
  type: InventoryType;
}

/** Badge que distingue un acta de entrega de una de devolución. */
function InventoryTypeBadge({ type }: InventoryTypeBadgeProps): JSX.Element {
  return <Badge variant={TYPE_VARIANT[type]}>{INVENTORY_TYPE_LABELS[type]}</Badge>;
}

export default InventoryTypeBadge;
