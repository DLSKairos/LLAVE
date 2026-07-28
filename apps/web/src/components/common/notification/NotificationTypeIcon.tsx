import { AlertTriangle, Bell, Building2, CreditCard, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NotificationTypeIconProps {
  /** `Notification.relatedEntity` (sección 5): 'Payment' | 'Contract' | 'Property' | null. */
  relatedEntity: string | null;
  /** `Notification.type` (string libre, ver `NOTIFICATION_TYPES` del backend). */
  type: string;
}

/** Ícono + color del círculo de una notificación, según su entidad relacionada y tipo. */
function NotificationTypeIcon({ relatedEntity, type }: NotificationTypeIconProps): JSX.Element {
  const isUrgent = type.includes('OVERDUE');

  const Icon =
    relatedEntity === 'Payment'
      ? CreditCard
      : relatedEntity === 'Contract'
        ? FileText
        : relatedEntity === 'Property'
          ? Building2
          : isUrgent
            ? AlertTriangle
            : Bell;

  return (
    <div
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full',
        isUrgent ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary',
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
    </div>
  );
}

export default NotificationTypeIcon;
