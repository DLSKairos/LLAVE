import { Camera, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import {
  ALLOWED_MAINTENANCE_PHOTO_MIME_TYPES,
  MAX_MAINTENANCE_PHOTOS,
  MAX_MAINTENANCE_PHOTO_SIZE_BYTES,
  isAllowedMaintenancePhoto,
} from '@/lib/maintenance-photo.constants';
import { Button } from '@/components/ui/Button';

interface MaintenancePhotosFieldProps {
  photos: File[];
  onChange: (photos: File[]) => void;
  errorMessage?: string | null;
}

/**
 * Campo de fotos del daño (sección 8.3, Bloque 10): 1 a 5 fotos con preview,
 * `capture="environment"` para abrir la cámara trasera directamente
 * (mobile-first: se reporta con el celular frente al daño). Espejo de los
 * límites de `MaintenanceController` (5 fotos, 10MB cada una).
 */
function MaintenancePhotosField({
  photos,
  onChange,
  errorMessage,
}: MaintenancePhotosFieldProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  useEffect(() => {
    const urls = photos.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [photos]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const incoming = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    if (incoming.length === 0) return;

    const validFiles: File[] = [];
    for (const file of incoming) {
      if (!isAllowedMaintenancePhoto(file)) {
        toast.error(`"${file.name}" no es una foto válida (máximo 10MB, solo imágenes).`);
        continue;
      }
      validFiles.push(file);
    }

    const merged = [...photos, ...validFiles];
    if (merged.length > MAX_MAINTENANCE_PHOTOS) {
      toast.error(`Puedes adjuntar máximo ${MAX_MAINTENANCE_PHOTOS} fotos.`);
    }

    onChange(merged.slice(0, MAX_MAINTENANCE_PHOTOS));
  };

  const handleRemove = (index: number): void => {
    onChange(photos.filter((_, photoIndex) => photoIndex !== index));
  };

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant="outline"
        className="sm:self-start"
        disabled={photos.length >= MAX_MAINTENANCE_PHOTOS}
        onClick={() => inputRef.current?.click()}
      >
        <Camera className="size-4" aria-hidden="true" />
        Tomar o subir fotos del daño
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_MAINTENANCE_PHOTO_MIME_TYPES.join(',')}
        capture="environment"
        multiple
        className="hidden"
        onChange={handleChange}
      />

      {photos.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Adjunta entre 1 y {MAX_MAINTENANCE_PHOTOS} fotos del daño (máximo{' '}
          {MAX_MAINTENANCE_PHOTO_SIZE_BYTES / (1024 * 1024)}MB cada una).
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-md border"
            >
              <img
                src={previewUrls[index]}
                alt={`Vista previa de la foto ${index + 1} del daño`}
                className="size-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label={`Quitar foto ${index + 1}`}
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white transition-opacity hover:bg-black/80"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {errorMessage && <span className="text-xs text-destructive">{errorMessage}</span>}
    </div>
  );
}

export default MaintenancePhotosField;
