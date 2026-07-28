import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import LazyImage from '@/components/common/LazyImage';
import { cn } from '@/lib/utils';

interface PropertyGalleryProps {
  photos: string[];
  propertyName: string;
}

/** Galería de fotos del inmueble: foto principal + miniaturas seleccionables. */
function PropertyGallery({ photos, propertyName }: PropertyGalleryProps): JSX.Element {
  const [activeIndex, setActiveIndex] = useState(0);

  if (photos.length === 0) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-lg border bg-muted text-muted-foreground">
        <ImageOff className="size-10" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="aspect-video w-full overflow-hidden rounded-lg border bg-muted">
        <LazyImage
          src={photos[activeIndex]}
          alt={`Foto ${activeIndex + 1} de ${propertyName}`}
          wrapperClassName="size-full"
          className="size-full object-cover"
        />
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {photos.map((photo, index) => (
            <button
              key={photo}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Ver foto ${index + 1} de ${propertyName}`}
              aria-current={index === activeIndex}
              className={cn(
                'size-16 shrink-0 overflow-hidden rounded-md border-2',
                index === activeIndex ? 'border-primary' : 'border-transparent',
              )}
            >
              <LazyImage
                src={photo}
                alt=""
                wrapperClassName="size-full"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default PropertyGallery;
