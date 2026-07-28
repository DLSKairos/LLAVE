import { PROPERTY_TYPE_LABELS, type Property } from '@llave/shared';
import { ImageOff, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import LazyImage from '@/components/common/LazyImage';
import PropertyStatusBadge from '@/components/common/property/PropertyStatusBadge';
import { Card, CardContent } from '@/components/ui/Card';

interface PropertyCardProps {
  property: Property;
  /** `/landlord` o `/agency`, según quién esté viendo la lista. */
  basePath: string;
}

/** Card de un inmueble en el grid de `/[rol]/properties`. */
function PropertyCard({ property, basePath }: PropertyCardProps): JSX.Element {
  const mainPhoto = property.photos[0];

  return (
    <Link to={`${basePath}/properties/${property.id}`} className="block">
      <Card className="h-full overflow-hidden transition-shadow hover:shadow-md">
        <div className="aspect-video w-full overflow-hidden bg-muted">
          {mainPhoto ? (
            <LazyImage
              src={mainPhoto}
              alt={`Foto de ${property.name}`}
              wrapperClassName="size-full"
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <ImageOff className="size-8" aria-hidden="true" />
            </div>
          )}
        </div>
        <CardContent className="flex flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-semibold">{property.name}</h3>
            <PropertyStatusBadge status={property.status} />
          </div>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">{property.city}</span>
          </p>
          <div className="mt-1 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{PROPERTY_TYPE_LABELS[property.type]}</span>
            <span className="font-medium text-muted-foreground">Sin contrato</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default PropertyCard;
