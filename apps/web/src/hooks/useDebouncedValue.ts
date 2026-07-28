import { useEffect, useState } from 'react';

/** Devuelve `value` retrasado `delayMs` milisegundos. Usado en filtros de búsqueda (p.ej. ciudad). */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeoutId = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timeoutId);
  }, [value, delayMs]);

  return debouncedValue;
}
