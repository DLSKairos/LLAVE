import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { getNotificationsPathForRole } from '@/lib/routes';
import { useUnreadNotificationsCount } from '@/services/notification.service';
import { useAuthStore } from '@/stores/auth.store';

const UNREAD_COUNT_REFETCH_INTERVAL_MS = 60 * 1000;
const MAX_DISPLAYED_COUNT = 9;

/**
 * Campanita del topbar del `DashboardLayout` (Bloque 8): muestra el conteo
 * de no leídas (con polling cada 60s) y navega al centro de notificaciones
 * del rol actual al hacer clic.
 */
function NotificationBell(): JSX.Element | null {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const { unreadCount } = useUnreadNotificationsCount({
    refetchInterval: UNREAD_COUNT_REFETCH_INTERVAL_MS,
  });

  if (!user) {
    return null;
  }

  const displayedCount =
    unreadCount > MAX_DISPLAYED_COUNT ? `${MAX_DISPLAYED_COUNT}+` : unreadCount;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="relative"
      aria-label={unreadCount > 0 ? `Notificaciones, ${unreadCount} sin leer` : 'Notificaciones'}
      onClick={() => navigate(getNotificationsPathForRole(user.role))}
    >
      <Bell className="size-5" aria-hidden="true" />
      {unreadCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-white">
          {displayedCount}
        </span>
      )}
    </Button>
  );
}

export default NotificationBell;
