import { PAYMENT_METHOD, PAYMENT_METHOD_LABELS, type PaymentMethod } from '@llave/shared';
import { Banknote, Building2, CreditCard, Landmark, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const METHOD_ORDER: PaymentMethod[] = [
  PAYMENT_METHOD.PSE,
  PAYMENT_METHOD.NEQUI,
  PAYMENT_METHOD.BANCOLOMBIA,
  PAYMENT_METHOD.CREDIT_CARD,
  PAYMENT_METHOD.DEBIT_CARD,
];

const METHOD_ICONS: Record<PaymentMethod, ReactNode> = {
  PSE: <Landmark className="size-5" aria-hidden="true" />,
  NEQUI: <Smartphone className="size-5" aria-hidden="true" />,
  BANCOLOMBIA: <Building2 className="size-5" aria-hidden="true" />,
  CREDIT_CARD: <CreditCard className="size-5" aria-hidden="true" />,
  DEBIT_CARD: <Banknote className="size-5" aria-hidden="true" />,
};

interface PaymentMethodSelectorProps {
  value: PaymentMethod | undefined;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
}

/**
 * Selector visual del método de pago (sección 8.3): tarjetas seleccionables
 * con ícono, usadas en `/tenant/payments/:id/pay`. Implementado como
 * `radiogroup` accesible (navegable con teclado) en vez de un `<Select>`,
 * ya que el documento pide "selector visual ... cards".
 */
function PaymentMethodSelector({
  value,
  onChange,
  disabled,
}: PaymentMethodSelectorProps): JSX.Element {
  return (
    <div role="radiogroup" aria-label="Método de pago" className="grid gap-3 sm:grid-cols-2">
      {METHOD_ORDER.map((method) => {
        const isSelected = value === method;

        return (
          <button
            key={method}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={disabled}
            onClick={() => onChange(method)}
            className={cn(
              'flex items-center gap-3 rounded-lg border p-4 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
              isSelected
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-input hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-full',
                isSelected
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              {METHOD_ICONS[method]}
            </span>
            {PAYMENT_METHOD_LABELS[method]}
          </button>
        );
      })}
    </div>
  );
}

export default PaymentMethodSelector;
