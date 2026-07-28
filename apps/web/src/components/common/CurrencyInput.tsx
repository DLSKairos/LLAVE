import { formatNumberCO } from '@llave/shared';
import { forwardRef, type ChangeEvent, type InputHTMLAttributes } from 'react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

export interface CurrencyInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type'
> {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}

/**
 * Input de moneda (COP): muestra el valor con puntos de miles
 * (`formatNumberCO`) y notifica el valor numérico crudo hacia el formulario.
 * Usado en el paso de condiciones del wizard de contrato (canon, depósito).
 */
const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onChange, className, ...props }, ref) => {
    // Un valor de 0 se muestra vacío (en vez de "0"): para un monto en pesos,
    // "sin definir" y "cero" son equivalentes en la UI y así se evita que el
    // usuario tenga que borrar el "0" antes de escribir el monto real.
    const displayValue = !value || Number.isNaN(value) ? '' : formatNumberCO(value);

    const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
      const digitsOnly = event.target.value.replace(/\D/g, '');
      onChange(digitsOnly === '' ? undefined : Number(digitsOnly));
    };

    return (
      <div className="relative">
        <Input
          ref={ref}
          inputMode="numeric"
          value={displayValue}
          onChange={handleChange}
          className={cn('pr-14', className)}
          {...props}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
          COP
        </span>
      </div>
    );
  },
);
CurrencyInput.displayName = 'CurrencyInput';

export default CurrencyInput;
