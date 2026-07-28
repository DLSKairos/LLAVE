import {
  formatDateLong,
  MAINTENANCE_STATUS_LABELS,
  type MaintenanceStatusHistoryItem,
} from '@llave/shared';
import { Circle } from 'lucide-react';

interface MaintenanceStatusTimelineProps {
  history: MaintenanceStatusHistoryItem[];
}

/**
 * Timeline vertical del historial de estados de un reporte (sección 8.2/8.3,
 * Bloque 10): estado, nota y fecha de cada cambio, más reciente primero.
 */
function MaintenanceStatusTimeline({ history }: MaintenanceStatusTimelineProps): JSX.Element {
  const sorted = [...history].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <ol className="flex flex-col gap-4">
      {sorted.map((entry, index) => (
        <li key={entry.id} className="relative flex gap-3 pb-1">
          <div className="flex flex-col items-center">
            <Circle
              className={
                index === 0
                  ? 'size-3 shrink-0 fill-primary text-primary'
                  : 'size-3 shrink-0 fill-muted-foreground/30 text-muted-foreground/30'
              }
              aria-hidden="true"
            />
            {index < sorted.length - 1 && (
              <div className="mt-1 w-px flex-1 bg-border" aria-hidden="true" />
            )}
          </div>
          <div className="flex flex-col gap-0.5 pb-2">
            <p className="text-sm font-medium">{MAINTENANCE_STATUS_LABELS[entry.status]}</p>
            {entry.note && <p className="text-sm text-muted-foreground">{entry.note}</p>}
            <p className="text-xs text-muted-foreground">{formatDateLong(entry.createdAt)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default MaintenanceStatusTimeline;
