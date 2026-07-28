import { ImagePlus, Trash2 } from 'lucide-react';
import { useRef, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import LazyImage from '@/components/common/LazyImage';
import { Button } from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api';
import {
  ALLOWED_PHOTO_MIME_TYPES,
  MAX_PHOTOS_PER_UPLOAD,
  isAllowedPhotoFile,
} from '@/lib/property-photo.constants';
import { getPropertyPhotoStoragePath } from '@/lib/property-photo.utils';
import { useDeletePropertyPhoto, useUploadPropertyPhotos } from '@/services/property.service';

interface PropertyPhotosManagerProps {
  propertyId: string;
  /** URLs firmadas, tal como llegan de `GET /api/properties/:id`. */
  photos: string[];
}

/** Gestión de fotos existentes de un inmueble: ver, eliminar y agregar más (página de edición). */
function PropertyPhotosManager({ propertyId, photos }: PropertyPhotosManagerProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadMutation = useUploadPropertyPhotos();
  const deleteMutation = useDeletePropertyPhoto();

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';

    if (files.length === 0) return;

    const validFiles = files.filter((file) => {
      if (!isAllowedPhotoFile(file)) {
        toast.error(`"${file.name}" no es una foto válida (máximo 5MB, solo imágenes).`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    if (photos.length + validFiles.length > MAX_PHOTOS_PER_UPLOAD) {
      toast.error(`Este inmueble puede tener máximo ${MAX_PHOTOS_PER_UPLOAD} fotos.`);
      return;
    }

    try {
      await uploadMutation.mutateAsync({ id: propertyId, files: validFiles });
      toast.success('Fotos agregadas correctamente.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos subir las fotos. Intenta de nuevo.'));
    }
  };

  const handleDelete = async (photoUrl: string): Promise<void> => {
    const photoPath = getPropertyPhotoStoragePath(photoUrl, propertyId);
    try {
      await deleteMutation.mutateAsync({ id: propertyId, photoPath });
      toast.success('Foto eliminada.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos eliminar la foto. Intenta de nuevo.'));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Este inmueble todavía no tiene fotos.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {photos.map((photo) => (
            <div
              key={photo}
              className="group relative aspect-square overflow-hidden rounded-md border"
            >
              <LazyImage
                src={photo}
                alt="Foto del inmueble"
                wrapperClassName="size-full"
                className="size-full object-cover"
              />
              <button
                type="button"
                onClick={() => void handleDelete(photo)}
                disabled={deleteMutation.isPending}
                aria-label="Eliminar esta foto"
                className="absolute right-1 top-1 flex size-7 items-center justify-center rounded-full bg-black/60 text-white transition-opacity hover:bg-black/80 disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploadMutation.isPending || photos.length >= MAX_PHOTOS_PER_UPLOAD}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus className="size-4" aria-hidden="true" />
          {uploadMutation.isPending ? 'Subiendo...' : 'Agregar fotos'}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_PHOTO_MIME_TYPES.join(',')}
          multiple
          className="hidden"
          onChange={(event) => void handleUpload(event)}
        />
      </div>
    </div>
  );
}

export default PropertyPhotosManager;
