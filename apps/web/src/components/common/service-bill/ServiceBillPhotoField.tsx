import { Camera } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/Button';

const MAX_SERVICE_BILL_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_SERVICE_BILL_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

function isAllowedServiceBillPhoto(file: File): boolean {
  return (
    ALLOWED_SERVICE_BILL_PHOTO_MIME_TYPES.includes(file.type) &&
    file.size <= MAX_SERVICE_BILL_PHOTO_SIZE_BYTES
  );
}

interface ServiceBillPhotoFieldProps {
  photo: File | undefined;
  onChange: (photo: File | undefined) => void;
  errorMessage?: string | null;
}

/**
 * Campo de foto del recibo de servicio (sección 8.2/8.3, Bloque 9): preview
 * grande y `capture="environment"` para abrir la cámara trasera del celular
 * directamente (mobile-first: el usuario suele fotografiar el recibo físico
 * en el momento). Límite de 10MB, espejo del `MAX_PHOTO_SIZE_BYTES` de
 * `ServiceBillsController`.
 */
function ServiceBillPhotoField({
  photo,
  onChange,
  errorMessage,
}: ServiceBillPhotoFieldProps): JSX.Element {
  const [preview, setPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(photo);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!isAllowedServiceBillPhoto(file)) {
      setLocalError('La foto debe ser una imagen (JPG, PNG, WEBP o GIF) de máximo 10MB.');
      return;
    }

    setLocalError(null);
    onChange(file);
  };

  return (
    <div className="flex flex-col gap-3">
      {preview ? (
        <img
          src={preview}
          alt="Vista previa del recibo de servicio"
          className="aspect-video w-full max-w-md rounded-lg border object-cover"
        />
      ) : (
        <div className="flex aspect-video w-full max-w-md items-center justify-center rounded-lg border border-dashed text-muted-foreground">
          <Camera className="size-8" aria-hidden="true" />
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        className="sm:self-start"
        onClick={() => fileInputRef.current?.click()}
      >
        <Camera className="size-4" aria-hidden="true" />
        {photo ? 'Cambiar foto' : 'Tomar o subir foto del recibo'}
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_SERVICE_BILL_PHOTO_MIME_TYPES.join(',')}
        capture="environment"
        className="hidden"
        onChange={handleChange}
      />

      {(localError ?? errorMessage) && (
        <span className="text-xs text-destructive">{localError ?? errorMessage}</span>
      )}
    </div>
  );
}

export default ServiceBillPhotoField;
