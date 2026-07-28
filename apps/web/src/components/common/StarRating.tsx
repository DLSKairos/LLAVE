import { Star } from 'lucide-react';
import { useRef } from 'react';
import { cn } from '@/lib/utils';

const SIZE_CLASSES = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-7',
} as const;

type StarRatingSize = keyof typeof SIZE_CLASSES;

const MAX_STARS = 5;

interface StarRatingProps {
  /** Calificación actual. Admite decimales en modo lectura (p.ej. 3.5 pinta media estrella). */
  value: number;
  /** Si se pasa, el componente queda en modo input (click/tap + teclado). Sin esta prop es solo lectura. */
  onChange?: (value: number) => void;
  size?: StarRatingSize;
  /** Máximo de estrellas, por defecto 5 (rango de calificación del Bloque 12). */
  max?: number;
  /** Etiqueta accesible de la dimensión calificada, p.ej. "Pagos puntuales". */
  label?: string;
  className?: string;
}

/**
 * Estrellas de calificación reutilizables (Bloque 12): en modo lectura
 * pinta el promedio con relleno parcial (media estrella incluida); en modo
 * input es un `radiogroup` accesible por teclado (flechas, Home/End,
 * Enter/Espacio vía el propio `<button>`).
 */
function StarRating({
  value,
  onChange,
  size = 'md',
  max = MAX_STARS,
  label,
  className,
}: StarRatingProps): JSX.Element {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const sizeClass = SIZE_CLASSES[size];
  const isInteractive = typeof onChange === 'function';

  if (!isInteractive) {
    const roundedValue = Math.max(0, Math.min(max, value));
    return (
      <div
        role="img"
        aria-label={`${label ? `${label}: ` : ''}${roundedValue.toFixed(1)} de ${max} estrellas`}
        className={cn('inline-flex items-center gap-0.5', className)}
      >
        {Array.from({ length: max }, (_, index) => {
          const fillPercent = Math.round(Math.max(0, Math.min(1, roundedValue - index)) * 100);
          return (
            <span key={index} className="relative inline-block leading-none" aria-hidden="true">
              <Star className={cn(sizeClass, 'text-muted-foreground/30')} />
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
              >
                <Star className={cn(sizeClass, 'fill-amber-400 text-amber-400')} />
              </span>
            </span>
          );
        })}
      </div>
    );
  }

  const focusStar = (index: number): void => {
    buttonRefs.current[index]?.focus();
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentValue: number,
  ): void => {
    let nextValue: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      nextValue = Math.min(max, currentValue + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      nextValue = Math.max(1, currentValue - 1);
    } else if (event.key === 'Home') {
      nextValue = 1;
    } else if (event.key === 'End') {
      nextValue = max;
    }

    if (nextValue !== null) {
      event.preventDefault();
      onChange(nextValue);
      focusStar(nextValue - 1);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex items-center gap-1', className)}
    >
      {Array.from({ length: max }, (_, index) => {
        const starValue = index + 1;
        const isFilled = starValue <= value;
        return (
          <button
            key={index}
            ref={(node) => {
              buttonRefs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={value === starValue}
            aria-label={`${starValue} de ${max} estrellas`}
            tabIndex={value === starValue || (value === 0 && starValue === 1) ? 0 : -1}
            className="rounded-sm p-0.5 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
            onClick={() => onChange(starValue)}
            onKeyDown={(event) => handleKeyDown(event, starValue)}
          >
            <Star
              className={cn(
                sizeClass,
                isFilled ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40',
              )}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}

export default StarRating;
