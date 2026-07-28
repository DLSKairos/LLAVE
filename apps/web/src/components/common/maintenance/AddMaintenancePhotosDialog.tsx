import { Camera } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import FormError from '@/components/common/FormError';
import MaintenancePhotosField from '@/components/common/maintenance/MaintenancePhotosField';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { getApiErrorMessage } from '@/lib/api';
import { useAddMaintenancePhotos } from '@/services/maintenance.service';

interface AddMaintenancePhotosDialogProps {
  requestId: string;
}

/** Dialog "Agregar fotos" (sección 8.2/8.3, Bloque 10): fotos adicionales mientras el reporte no esté resuelto. */
function AddMaintenancePhotosDialog({ requestId }: AddMaintenancePhotosDialogProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const addPhotosMutation = useAddMaintenancePhotos();

  const handleOpenChange = (next: boolean): void => {
    setOpen(next);
    if (next) {
      setPhotos([]);
      setErrorMessage(null);
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (photos.length === 0) return;
    setErrorMessage(null);
    try {
      await addPhotosMutation.mutateAsync({ id: requestId, photos });
      toast.success('Agregamos las fotos al reporte.');
      setOpen(false);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos agregar las fotos.'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <Camera className="size-4" aria-hidden="true" />
          Agregar fotos
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Agregar fotos al reporte</DialogTitle>
          <DialogDescription>
            Suma más fotos del daño para complementar el reporte.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <FormError message={errorMessage} />
          <MaintenancePhotosField photos={photos} onChange={setPhotos} />
        </div>

        <DialogFooter>
          <Button
            type="button"
            disabled={photos.length === 0 || addPhotosMutation.isPending}
            onClick={() => void handleSubmit()}
          >
            {addPhotosMutation.isPending ? 'Subiendo...' : 'Agregar fotos'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AddMaintenancePhotosDialog;
