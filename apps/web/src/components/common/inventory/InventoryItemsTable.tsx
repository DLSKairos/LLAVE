import { formatCurrency, type InventoryItem, type UpdateInventoryItemPayload } from '@llave/shared';
import { ImageOff, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/AlertDialog';
import { Button } from '@/components/ui/Button';
import LazyImage from '@/components/common/LazyImage';
import InventoryConditionBadge from '@/components/common/inventory/InventoryConditionBadge';
import InventoryItemFormDialog from '@/components/common/inventory/InventoryItemFormDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { getApiErrorMessage } from '@/lib/api';
import { useRemoveInventoryItem, useUpdateInventoryItem } from '@/services/inventory.service';

interface InventoryItemsTableProps {
  inventoryId: string;
  items: InventoryItem[];
  /** `false` para vistas de solo lectura (p.ej. el arrendatario o un acta ya cerrada). */
  editable: boolean;
  /** Muestra las columnas de valor depreciado y % de depreciación (acta RETURN tras calcular). */
  showDepreciation?: boolean;
}

/**
 * Tabla de ítems de un acta de inventario. En modo editable permite editar
 * (reabre `InventoryItemFormDialog`) y eliminar cada ítem; en modo lectura
 * solo muestra los datos (usada por el arrendatario y por las actas ya
 * cerradas).
 */
function InventoryItemsTable({
  inventoryId,
  items,
  editable,
  showDepreciation = false,
}: InventoryItemsTableProps): JSX.Element {
  const updateItemMutation = useUpdateInventoryItem();
  const removeItemMutation = useRemoveInventoryItem();

  const handleUpdate = async (
    itemId: string,
    values: UpdateInventoryItemPayload,
    photo?: File,
  ): Promise<void> => {
    await updateItemMutation.mutateAsync({ id: inventoryId, itemId, dto: values, photo });
  };

  const handleDelete = async (itemId: string, name: string): Promise<void> => {
    try {
      await removeItemMutation.mutateAsync({ id: inventoryId, itemId });
      toast.success(`Se eliminó "${name}" del acta.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos eliminar el ítem.'));
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-14" />
          <TableHead>Ítem</TableHead>
          <TableHead>Condición</TableHead>
          <TableHead>Valor reposición</TableHead>
          {showDepreciation && <TableHead>Valor depreciado</TableHead>}
          {showDepreciation && <TableHead>% depreciación</TableHead>}
          {editable && <TableHead className="text-right">Acciones</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell>
              {item.photoUrl ? (
                <LazyImage
                  src={item.photoUrl}
                  alt={item.name}
                  wrapperClassName="size-10 rounded-md border"
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-10 items-center justify-center rounded-md border border-dashed text-muted-foreground">
                  <ImageOff className="size-4" aria-hidden="true" />
                </div>
              )}
            </TableCell>
            <TableCell>
              <p className="font-medium">{item.name}</p>
              {item.description && (
                <p className="max-w-xs truncate text-xs text-muted-foreground">
                  {item.description}
                </p>
              )}
            </TableCell>
            <TableCell>
              <InventoryConditionBadge condition={item.condition} />
            </TableCell>
            <TableCell>{formatCurrency(item.replacementValue)}</TableCell>
            {showDepreciation && (
              <TableCell>
                {item.depreciatedValue !== null
                  ? formatCurrency(item.depreciatedValue)
                  : 'Sin calcular'}
              </TableCell>
            )}
            {showDepreciation && (
              <TableCell>
                {item.depreciationRate !== null ? `${item.depreciationRate.toFixed(1)}%` : '—'}
              </TableCell>
            )}
            {editable && (
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <InventoryItemFormDialog
                    mode="edit"
                    item={item}
                    trigger={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar ${item.name}`}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </Button>
                    }
                    onSubmit={(values, photo) => handleUpdate(item.id, values, photo)}
                  />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Eliminar ${item.name}`}
                      >
                        <Trash2 className="size-4 text-destructive" aria-hidden="true" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar "{item.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta acción no se puede deshacer.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => void handleDelete(item.id, item.name)}
                          disabled={removeItemMutation.isPending}
                        >
                          {removeItemMutation.isPending ? 'Eliminando...' : 'Sí, eliminar'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default InventoryItemsTable;
