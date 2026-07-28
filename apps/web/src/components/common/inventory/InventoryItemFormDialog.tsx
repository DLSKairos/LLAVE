import {
  INVENTORY_ITEM_CONDITION,
  INVENTORY_ITEM_CONDITION_LABELS,
  type InventoryItem,
  type InventoryItemCondition,
} from '@llave/shared';
import { Camera, Plus } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/Button';
import CurrencyInput from '@/components/common/CurrencyInput';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import FormError from '@/components/common/FormError';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { getApiErrorMessage } from '@/lib/api';
import { ALLOWED_PHOTO_MIME_TYPES, isAllowedPhotoFile } from '@/lib/property-photo.constants';

export interface InventoryItemFormValues {
  name: string;
  description?: string;
  condition: InventoryItemCondition;
  replacementValue: number;
}

interface InventoryItemFormDialogProps {
  mode: 'create' | 'edit';
  item?: InventoryItem;
  trigger?: ReactNode;
  onSubmit: (values: InventoryItemFormValues, photo?: File) => Promise<void>;
}

const EMPTY_VALUES: InventoryItemFormValues = {
  name: '',
  description: '',
  condition: INVENTORY_ITEM_CONDITION.GOOD,
  replacementValue: 0,
};

/**
 * Modal para agregar/editar un ítem del acta de inventario: nombre,
 * descripción, condición (con color), valor de reposición y foto opcional
 * (con `capture="environment"` para abrir la cámara trasera en móviles,
 * dado que esta pantalla se usa en el inmueble). Reutilizado por
 * `InventoryItemsTable` tanto para crear como para editar.
 */
function InventoryItemFormDialog({
  mode,
  item,
  trigger,
  onSubmit,
}: InventoryItemFormDialogProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<InventoryItemFormValues>(EMPTY_VALUES);
  const [photoFile, setPhotoFile] = useState<File | undefined>(undefined);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setValues(
      item
        ? {
            name: item.name,
            description: item.description ?? '',
            condition: item.condition,
            replacementValue: item.replacementValue,
          }
        : EMPTY_VALUES,
    );
    setPhotoFile(undefined);
    setPhotoPreview(item?.photoUrl ?? null);
    setErrorMessage(null);
  }, [open, item]);

  useEffect(() => {
    if (!photoFile) return;
    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile]);

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!isAllowedPhotoFile(file)) {
      setErrorMessage('La foto debe ser una imagen (JPG, PNG, WEBP o GIF) de máximo 5MB.');
      return;
    }

    setErrorMessage(null);
    setPhotoFile(file);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!values.name.trim()) {
      setErrorMessage('Ingresa el nombre del ítem.');
      return;
    }
    if (values.replacementValue === undefined || Number.isNaN(values.replacementValue)) {
      setErrorMessage('Ingresa el valor de reposición.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await onSubmit(
        {
          name: values.name.trim(),
          description: values.description?.trim() || undefined,
          condition: values.condition,
          replacementValue: values.replacementValue,
        },
        photoFile,
      );
      setOpen(false);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos guardar el ítem. Intenta de nuevo.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button type="button">
            <Plus className="size-4" aria-hidden="true" />
            Agregar ítem
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Agregar ítem' : 'Editar ítem'}</DialogTitle>
          <DialogDescription>
            Registra el estado y el valor de reposición de este elemento del inmueble.
          </DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)}>
          <FormError message={errorMessage} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="item-name">Nombre del ítem</Label>
            <Input
              id="item-name"
              placeholder="p.ej. Estufa a gas"
              value={values.name}
              onChange={(event) => setValues((prev) => ({ ...prev, name: event.target.value }))}
              maxLength={120}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="item-condition">Condición</Label>
              <Select
                value={values.condition}
                onValueChange={(next) =>
                  setValues((prev) => ({ ...prev, condition: next as InventoryItemCondition }))
                }
              >
                <SelectTrigger id="item-condition">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(INVENTORY_ITEM_CONDITION).map((condition) => (
                    <SelectItem key={condition} value={condition}>
                      {INVENTORY_ITEM_CONDITION_LABELS[condition]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="item-value">Valor de reposición</Label>
              <CurrencyInput
                id="item-value"
                value={values.replacementValue}
                onChange={(next) => setValues((prev) => ({ ...prev, replacementValue: next ?? 0 }))}
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="item-description">Descripción (opcional)</Label>
            <Textarea
              id="item-description"
              placeholder="Detalles adicionales, marca, número de serie..."
              value={values.description}
              onChange={(event) =>
                setValues((prev) => ({ ...prev, description: event.target.value }))
              }
              rows={2}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Foto (opcional)</Label>
            <div className="flex items-center gap-3">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Vista previa del ítem"
                  className="size-16 shrink-0 rounded-md border object-cover"
                />
              ) : (
                <div className="flex size-16 shrink-0 items-center justify-center rounded-md border border-dashed text-muted-foreground">
                  <Camera className="size-5" aria-hidden="true" />
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="size-4" aria-hidden="true" />
                {photoPreview ? 'Cambiar foto' : 'Tomar/subir foto'}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_PHOTO_MIME_TYPES.join(',')}
                capture="environment"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando...' : 'Guardar ítem'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default InventoryItemFormDialog;
