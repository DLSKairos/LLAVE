import { Bell, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import NotificationListItem from '@/components/common/notification/NotificationListItem';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import QueryErrorState from '@/components/common/QueryErrorState';
import { Button } from '@/components/ui/Button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useAuthStore } from '@/stores/auth.store';
import { useMarkAllNotificationsRead, useNotifications } from '@/services/notification.service';

const PAGE_SIZE = 20;
const FILTER_ALL = 'all';
const FILTER_UNREAD = 'unread';
type NotificationFilterTab = typeof FILTER_ALL | typeof FILTER_UNREAD;

/**
 * Centro de notificaciones (Bloque 8, sección 8.2/8.3/8.4): compartido entre
 * los 3 roles — solo cambia el `basePath` usado para resolver los enlaces de
 * cada notificación (`resolveNotificationLink`, dentro de cada fila).
 */
function NotificationsView(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const [filterTab, setFilterTab] = useState<NotificationFilterTab>(FILTER_ALL);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useNotifications({
    page,
    limit: PAGE_SIZE,
    read: filterTab === FILTER_UNREAD ? 'false' : undefined,
  });
  const markAllReadMutation = useMarkAllNotificationsRead();

  if (!user) {
    return <p className="text-sm text-muted-foreground">Cargando...</p>;
  }

  const notifications = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const handleTabChange = (value: string): void => {
    setFilterTab(value === FILTER_UNREAD ? FILTER_UNREAD : FILTER_ALL);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Notificaciones</h1>
          <p className="text-sm text-muted-foreground">
            Entérate de pagos, contratos y alertas de tus inmuebles.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={unreadCount === 0 || markAllReadMutation.isPending}
          onClick={() => markAllReadMutation.mutate()}
        >
          <CheckCheck className="size-4" aria-hidden="true" />
          {markAllReadMutation.isPending ? 'Marcando...' : 'Marcar todas como leídas'}
        </Button>
      </div>

      <Tabs value={filterTab} onValueChange={handleTabChange}>
        <TabsList className="w-fit">
          <TabsTrigger value={FILTER_ALL}>Todas</TabsTrigger>
          <TabsTrigger value={FILTER_UNREAD}>
            No leídas{unreadCount > 0 ? ` (${unreadCount})` : ''}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div
            role="status"
            aria-label="Cargando notificaciones"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </div>
      ) : isError ? (
        <QueryErrorState
          message="No pudimos cargar tus notificaciones."
          onRetry={() => void refetch()}
        />
      ) : notifications.length > 0 ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            {notifications.map((notification) => (
              <NotificationListItem
                key={notification.id}
                notification={notification}
                role={user.role}
              />
            ))}
          </div>
          <Pagination
            page={data?.page ?? page}
            limit={data?.limit ?? PAGE_SIZE}
            total={data?.total ?? 0}
            itemsLabel={data?.total === 1 ? 'notificación' : 'notificaciones'}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon={<Bell className="size-6" aria-hidden="true" />}
          title={
            filterTab === FILTER_UNREAD
              ? 'No tienes notificaciones sin leer'
              : 'Todavía no tienes notificaciones'
          }
          description={
            filterTab === FILTER_UNREAD
              ? 'Cuando tengas novedades pendientes por revisar, aparecerán aquí.'
              : 'Te avisaremos aquí de pagos, contratos y otras alertas importantes.'
          }
        />
      )}
    </div>
  );
}

export default NotificationsView;
