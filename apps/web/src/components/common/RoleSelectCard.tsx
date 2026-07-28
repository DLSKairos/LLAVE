import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface RoleSelectCardProps {
  name: string;
  value: string;
  checked: boolean;
  title: string;
  description: string;
  icon: ReactNode;
  onSelect: (value: string) => void;
}

/** Card seleccionable (radio accesible) usada en /register para elegir el rol. */
function RoleSelectCard({
  name,
  value,
  checked,
  title,
  description,
  icon,
  onSelect,
}: RoleSelectCardProps): JSX.Element {
  return (
    <label
      className={cn(
        'flex cursor-pointer flex-col gap-1 rounded-lg border p-4 transition-colors hover:border-primary/60 has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2',
        checked ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-input',
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="sr-only"
      />
      <span className="flex items-center gap-2 text-sm font-semibold">
        {icon}
        {title}
      </span>
      <span className="text-xs text-muted-foreground">{description}</span>
    </label>
  );
}

export default RoleSelectCard;
