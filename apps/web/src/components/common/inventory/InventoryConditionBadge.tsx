import {
  INVENTORY_ITEM_CONDITION,
  INVENTORY_ITEM_CONDITION_LABELS,
  type InventoryItemCondition,
} from '@llave/shared';
import { Badge, type BadgeProps } from '@/components/ui/Badge';

const CONDITION_VARIANT: Record<InventoryItemCondition, BadgeProps['variant']> = {
  [INVENTORY_ITEM_CONDITION.GOOD]: 'success',
  [INVENTORY_ITEM_CONDITION.REGULAR]: 'warning',
  [INVENTORY_ITEM_CONDITION.PRE_DAMAGED]: 'destructive',
};

interface InventoryConditionBadgeProps {
  condition: InventoryItemCondition;
}

/** Badge de color según la condición de un ítem del inventario (Bueno/Regular/Averiado previo). */
function InventoryConditionBadge({ condition }: InventoryConditionBadgeProps): JSX.Element {
  return (
    <Badge variant={CONDITION_VARIANT[condition]}>
      {INVENTORY_ITEM_CONDITION_LABELS[condition]}
    </Badge>
  );
}

export default InventoryConditionBadge;
