import {
  MAINTENANCE_URGENCY,
  MAINTENANCE_URGENCY_LABELS,
  type MaintenanceUrgency,
} from '@llave/shared';
import { AlertTriangle, CircleAlert, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UrgencyOption {
  value: MaintenanceUrgency;
  description: string;
  icon: JSX.Element;
  selectedClassName: string;
}

const URGENCY_OPTIONS: UrgencyOption[] = [
  {
    value: MAINTENANCE_URGENCY.LOW,
    description: 'Puede esperar, no afecta el uso del inmueble.',
    icon: <CircleAlert className="size-5" aria-hidden="true" />,
    selectedClassName: 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 text-emerald-800',
  },
  {
    value: MAINTENANCE_URGENCY.MEDIUM,
    description: 'Debería atenderse pronto, molesta el día a día.',
    icon: <AlertTriangle className="size-5" aria-hidden="true" />,
    selectedClassName: 'border-amber-500 bg-amber-50 ring-1 ring-amber-500 text-amber-800',
  },
  {
    value: MAINTENANCE_URGENCY.HIGH,
    description: 'Urgente: riesgo o afecta gravemente el inmueble.',
    icon: <Flame className="size-5" aria-hidden="true" />,
    selectedClassName: 'border-red-500 bg-red-50 ring-1 ring-red-500 text-red-800',
  },
];

interface MaintenanceUrgencySelectorProps {
  value: MaintenanceUrgency | undefined;
  onChange: (value: MaintenanceUrgency) => void;
}

/**
 * Selector de urgencia inicial del reporte (sección 8.3): 3 cards
 * seleccionables (radio accesible) con colores verde/ámbar/rojo, mismo
 * patrón que `RoleSelectCard`.
 */
function MaintenanceUrgencySelector({
  value,
  onChange,
}: MaintenanceUrgencySelectorProps): JSX.Element {
  return (
    <div role="radiogroup" aria-label="Urgencia del daño" className="grid gap-3 sm:grid-cols-3">
      {URGENCY_OPTIONS.map((option) => {
        const isSelected = value === option.value;
        return (
          <label
            key={option.value}
            className={cn(
              'flex cursor-pointer flex-col gap-1.5 rounded-lg border p-4 transition-colors hover:border-primary/60 has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2',
              isSelected ? option.selectedClassName : 'border-input',
            )}
          >
            <input
              type="radio"
              name="maintenance-urgency"
              value={option.value}
              checked={isSelected}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="flex items-center gap-2 text-sm font-semibold">
              {option.icon}
              {MAINTENANCE_URGENCY_LABELS[option.value]}
            </span>
            <span className="text-xs opacity-90">{option.description}</span>
          </label>
        );
      })}
    </div>
  );
}

export default MaintenanceUrgencySelector;
