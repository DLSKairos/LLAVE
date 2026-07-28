import {
  PROPERTY_STATUS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE,
  PROPERTY_TYPE_LABELS,
  type PropertyStatus,
  type PropertyType,
} from '@llave/shared';
import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const ALL_VALUE = 'ALL';
const CITY_DEBOUNCE_MS = 400;

export interface PropertyFiltersValue {
  type?: PropertyType;
  status?: PropertyStatus;
  city?: string;
}

interface PropertyFiltersProps {
  value: PropertyFiltersValue;
  onChange: (partial: PropertyFiltersValue) => void;
}

/** Filtros de la lista de inmuebles: tipo, estado y ciudad (con debounce). */
function PropertyFilters({ value, onChange }: PropertyFiltersProps): JSX.Element {
  const [cityInput, setCityInput] = useState(value.city ?? '');
  const debouncedCity = useDebouncedValue(cityInput, CITY_DEBOUNCE_MS);

  useEffect(() => {
    onChange({ city: debouncedCity.trim() || undefined });
    // Solo reacciona al valor debounced de ciudad; `onChange` fusiona con
    // los demás filtros del lado del componente padre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedCity]);

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Select
        value={value.type ?? ALL_VALUE}
        onValueChange={(next) =>
          onChange({ type: next === ALL_VALUE ? undefined : (next as PropertyType) })
        }
      >
        <SelectTrigger aria-label="Filtrar por tipo de inmueble">
          <SelectValue placeholder="Tipo de inmueble" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>Todos los tipos</SelectItem>
          {Object.values(PROPERTY_TYPE).map((type) => (
            <SelectItem key={type} value={type}>
              {PROPERTY_TYPE_LABELS[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={value.status ?? ALL_VALUE}
        onValueChange={(next) =>
          onChange({ status: next === ALL_VALUE ? undefined : (next as PropertyStatus) })
        }
      >
        <SelectTrigger aria-label="Filtrar por estado del inmueble">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>Todos los estados</SelectItem>
          {Object.values(PROPERTY_STATUS).map((status) => (
            <SelectItem key={status} value={status}>
              {PROPERTY_STATUS_LABELS[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        placeholder="Filtrar por ciudad"
        aria-label="Filtrar por ciudad"
        value={cityInput}
        onChange={(event) => setCityInput(event.target.value)}
      />
    </div>
  );
}

export default PropertyFilters;
