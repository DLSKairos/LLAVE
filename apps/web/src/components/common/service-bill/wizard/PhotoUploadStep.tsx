import { useState } from 'react';
import FormError from '@/components/common/FormError';
import ServiceBillPhotoField from '@/components/common/service-bill/ServiceBillPhotoField';
import { Button } from '@/components/ui/Button';

interface PhotoUploadStepProps {
  defaultPhoto: File | undefined;
  isSubmitting: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onSubmit: (photo: File) => void;
}

/** Paso 3 del flujo de subida de recibo: foto del recibo físico y envío para análisis de IA. */
function PhotoUploadStep({
  defaultPhoto,
  isSubmitting,
  errorMessage,
  onBack,
  onSubmit,
}: PhotoUploadStepProps): JSX.Element {
  const [photo, setPhoto] = useState<File | undefined>(defaultPhoto);

  return (
    <div className="flex flex-col gap-4">
      <FormError message={errorMessage} />
      <ServiceBillPhotoField photo={photo} onChange={setPhoto} />

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
          Atrás
        </Button>
        <Button
          type="button"
          disabled={!photo || isSubmitting}
          onClick={() => photo && onSubmit(photo)}
        >
          {isSubmitting ? 'Analizando recibo...' : 'Subir y analizar recibo'}
        </Button>
      </div>
    </div>
  );
}

export default PhotoUploadStep;
