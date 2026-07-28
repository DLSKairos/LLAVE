import { formatRelativeTime, type NotificationItem, type UserRole } from '@llave/shared';
import { useNavigate } from 'react-router-dom';
import NotificationTypeIcon from '@/components/common/notification/NotificationTypeIcon';
import { resolveNotificationLink } from '@/lib/notification-links';
import { cn } from '@/lib/utils';
import { useMarkNotificationRead } from '@/services/notification.service';

interface NotificationListItemProps {
  notification: NotificationItem;
  role: UserRole;
}

/**
 * Fila del centro de notificaciones (Bloque 8): ícono según el tipo, título,
 * cuerpo, fecha relativa y un punto indicador si no está leída. Al hacer
 * clic, marca la notificación como leída (si hacía falta) y navega a la
 * entidad relacionada, si el mapeo la reconoce (`resolveNotificationLink`).
 */
function NotificationListItem({ notification, role }: NotificationListItemProps): JSX.Element {
  const navigate = useNavigate();
  const markReadMutation = useMarkNotificationRead();
  const isUnread = notification.readAt === null;

  const handleClick = (): void => {
    if (isUnread) {
      markReadMutation.mutate(notification.id);
    }

    const link = resolveNotificationLink(notification, role);
    if (link) {
      navigate(link);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent',
        isUnread ? 'border-primary/20 bg-primary/5' : 'border-transparent',
      )}
    >
      <NotificationTypeIcon relatedEntity={notification.relatedEntity} type={notification.type} />

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-start justify-between gap-2">
          <p className={cn('text-sm', isUnread ? 'font-semibold' : 'font-medium')}>
            {notification.title}
          </p>
          {isUnread && (
            <span
              className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
              aria-label="No leída"
              role="status"
            />
          )}
        </div>
        <p className="text-sm text-muted-foreground">{notification.body}</p>
        <span className="text-xs text-muted-foreground">
          {formatRelativeTime(notification.createdAt)}
        </span>
      </div>
    </button>
  );
}

export default NotificationListItem;
