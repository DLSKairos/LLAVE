import { PROPERTY_TYPE_LABELS, type Property } from '@llave/shared';
import { Building2, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';

interface ContractPropertyStepProps {
  properties: Property[];
  isLoading: boolean;
  defaultPropertyId?: string;
  /** `/landlord` o `/agency`, usado para el CTA de "Agregar inmueble" en el estado vacío. */
  basePath: string;
  onNext: (propertyId: string) => void;
}

/** Paso 1 del wizard de contrato: selección del inmueble (solo los que no tienen ya un contrato activo). */
function ContractPropertyStep({
  properties,
  isLoading,
  defaultPropertyId,
  basePath,
  onNext,
}: ContractPropertyStepProps): JSX.Element {
  const [propertyId, setPropertyId] = useState(defaultPropertyId ?? '');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div
          role="status"
          aria-label="Cargando inmuebles"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <EmptyState
        icon={<Building2 className="size-6" aria-hidden="true" />}
        title="No tienes inmuebles disponibles"
        description="Todos tus inmuebles ya tienen un contrato activo, o aún no has agregado ninguno. Agrega o libera un inmueble para poder crear un contrato."
        action={
          <Button asChild>
            <Link to={`${basePath}/properties/new`}>
              <Plus className="size-4" aria-hidden="true" />
              Agregar inmueble
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium" htmlFor="contract-property">
          Inmueble
        </label>
        <Select value={propertyId} onValueChange={setPropertyId}>
          <SelectTrigger id="contract-property">
            <SelectValue placeholder="Selecciona un inmueble" />
          </SelectTrigger>
          <SelectContent>
            {properties.map((property) => (
              <SelectItem key={property.id} value={property.id}>
                {property.name} · {PROPERTY_TYPE_LABELS[property.type]} — {property.city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        type="button"
        className="sm:self-start"
        disabled={!propertyId}
        onClick={() => onNext(propertyId)}
      >
        Siguiente
      </Button>
    </div>
  );
}

export default ContractPropertyStep;
