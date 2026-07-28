import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Combina clases de Tailwind evitando conflictos (usado por shadcn/ui). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Formato compacto de un monto en pesos colombianos para ejes de gráficas,
 * p.ej. `formatCompactCurrency(1250000) // "1,3M"`. No usar para montos
 * mostrados al usuario (esos siempre van con `formatCurrency`, sin
 * abreviar, regla absoluta #5 del documento maestro) — solo para ejes de
 * `recharts` donde el espacio horizontal es limitado.
 */
export function formatCompactCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat('es-CO', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(amount);

  return formatted.replace(/\s/g, '');
}
