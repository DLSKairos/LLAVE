import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { useProperties } from '@/services/property.service';

const MAX_PROPERTIES_LOOKUP = 200;

interface PropertySelectStepProps {
  defaultValue: string | undefined;
  onNext: (propertyId: string) => void;
}

/** Paso 1 del flujo de subida de recibo: selecciona el inmueble sobre el que se sube el recibo. */
function PropertySelectStep({ defaultValue, onNext }: PropertySelectStepProps): JSX.Element {
  const [propertyId, setPropertyId] = useState<string | undefined>(defaultValue);
  const { data, isLoading } = useProperties({ limit: MAX_PROPERTIES_LOOKUP });
  const properties = data?.items ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="service-bill-new-property">Inmueble</Label>
        <Select value={propertyId ?? ''} onValueChange={setPropertyId} disabled={isLoading}>
          <SelectTrigger id="service-bill-new-property">
            <SelectValue
              placeholder={isLoading ? 'Cargando inmuebles...' : 'Selecciona un inmueble'}
            />
          </SelectTrigger>
          <SelectContent>
            {properties.map((property) => (
              <SelectItem key={property.id} value={property.id}>
                {property.name} — {property.city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!isLoading && properties.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Todavía no tienes inmuebles registrados. Crea uno antes de subir un recibo.
          </p>
        )}
      </div>

      <Button
        type="button"
        className="sm:self-start"
        disabled={!propertyId}
        onClick={() => propertyId && onNext(propertyId)}
      >
        Siguiente
      </Button>
    </div>
  );
}

export default PropertySelectStep;
