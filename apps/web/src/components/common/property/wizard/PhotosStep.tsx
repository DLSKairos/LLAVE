import { Button } from '@/components/ui/Button';
import PhotosDropzone from '@/components/common/property/PhotosDropzone';

interface PhotosStepProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  onBack: () => void;
  onNext: () => void;
}

/** Paso 2 del wizard: fotos del inmueble (se suben después de crearlo). */
function PhotosStep({ files, onFilesChange, onBack, onNext }: PhotosStepProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      <PhotosDropzone files={files} onChange={onFilesChange} />
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Atrás
        </Button>
        <Button type="button" onClick={onNext}>
          Siguiente
        </Button>
      </div>
    </div>
  );
}

export default PhotosStep;
