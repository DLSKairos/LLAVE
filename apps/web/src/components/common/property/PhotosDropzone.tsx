import { ImagePlus, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { toast } from 'sonner';
import {
  ALLOWED_PHOTO_MIME_TYPES,
  MAX_PHOTOS_PER_UPLOAD,
  MAX_PHOTO_SIZE_BYTES,
  isAllowedPhotoFile,
} from '@/lib/property-photo.constants';
import { cn } from '@/lib/utils';

interface PhotosDropzoneProps {
  files: File[];
  onChange: (files: File[]) => void;
}

/**
 * Dropzone de fotos con previews locales (paso 2 del wizard de creación de
 * inmueble). Las fotos NO se suben aquí: se guardan en memoria y se envían
 * con `POST /:id/photos` una vez creado el inmueble (ver `PropertyWizard`).
 */
function PhotosDropzone({ files, onChange }: PhotosDropzoneProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const addFiles = (incoming: FileList | File[]): void => {
    const incomingArray = Array.from(incoming);
    const validFiles: File[] = [];

    for (const file of incomingArray) {
      if (!isAllowedPhotoFile(file)) {
        toast.error(`"${file.name}" no es una foto válida (máximo 5MB, solo imágenes).`);
        continue;
      }
      validFiles.push(file);
    }

    const merged = [...files, ...validFiles];
    if (merged.length > MAX_PHOTOS_PER_UPLOAD) {
      toast.error(`Puedes agregar máximo ${MAX_PHOTOS_PER_UPLOAD} fotos.`);
    }

    onChange(merged.slice(0, MAX_PHOTOS_PER_UPLOAD));
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>): void => {
    if (event.target.files) {
      addFiles(event.target.files);
    }
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setIsDraggingOver(false);
    if (event.dataTransfer.files) {
      addFiles(event.dataTransfer.files);
    }
  };

  const handleRemove = (index: number): void => {
    onChange(files.filter((_, fileIndex) => fileIndex !== index));
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        role="button"
        tabIndex={0}
        aria-label="Agregar fotos del inmueble"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={handleDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-10 text-center transition-colors',
          isDraggingOver ? 'border-primary bg-primary/5' : 'border-input hover:bg-accent/50',
        )}
      >
        <Upload className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium">Arrastra tus fotos aquí o haz clic para elegirlas</p>
        <p className="text-xs text-muted-foreground">
          Hasta {MAX_PHOTOS_PER_UPLOAD} fotos, máximo 5MB cada una (JPG, PNG, WEBP o GIF)
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_PHOTO_MIME_TYPES.join(',')}
          multiple
          className="hidden"
          onChange={handleInputChange}
        />
      </div>

      {files.length === 0 ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ImagePlus className="size-3.5" aria-hidden="true" />
          Las fotos son opcionales: puedes agregarlas más tarde desde el detalle del inmueble.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-md border"
            >
              <img
                src={previewUrls[index]}
                alt={`Vista previa de ${file.name}`}
                className="size-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label={`Quitar foto ${file.name}`}
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white transition-opacity hover:bg-black/80"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {files.length >= MAX_PHOTOS_PER_UPLOAD && (
        <p className="text-xs text-muted-foreground">
          Alcanzaste el máximo de {MAX_PHOTOS_PER_UPLOAD} fotos (
          {MAX_PHOTO_SIZE_BYTES / (1024 * 1024)}MB máximo cada una).
        </p>
      )}
    </div>
  );
}

export default PhotosDropzone;
