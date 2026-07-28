import type {
  ApiSuccessResponse,
  MarkAllNotificationsReadResult,
  NotificationFilters,
  NotificationItem,
  PaginatedNotifications,
  SubscribePushPayload,
  UnsubscribePushPayload,
  UnsubscribePushResult,
  VapidPublicKeyResult,
} from '@llave/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

const NOTIFICATIONS_BASE_PATH = '/api/notifications';
const NOTIFICATIONS_QUERY_KEY = ['notifications'] as const;

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function fetchNotifications(filters: NotificationFilters): Promise<PaginatedNotifications> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaginatedNotifications>>(NOTIFICATIONS_BASE_PATH, {
      params: filters,
    }),
  );
}

function markNotificationRead(id: string): Promise<NotificationItem> {
  return unwrap(
    apiClient.patch<ApiSuccessResponse<NotificationItem>>(`${NOTIFICATIONS_BASE_PATH}/${id}/read`),
  );
}

function markAllNotificationsRead(): Promise<MarkAllNotificationsReadResult> {
  return unwrap(
    apiClient.patch<ApiSuccessResponse<MarkAllNotificationsReadResult>>(
      `${NOTIFICATIONS_BASE_PATH}/read-all`,
    ),
  );
}

function subscribePush(dto: SubscribePushPayload): Promise<unknown> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<unknown>>(`${NOTIFICATIONS_BASE_PATH}/push/subscribe`, dto),
  );
}

function unsubscribePush(dto: UnsubscribePushPayload): Promise<UnsubscribePushResult> {
  return unwrap(
    apiClient.delete<ApiSuccessResponse<UnsubscribePushResult>>(
      `${NOTIFICATIONS_BASE_PATH}/push/unsubscribe`,
      {
        data: dto,
      },
    ),
  );
}

/** GET público — no requiere sesión (ver `NotificationsController.getVapidPublicKey`). */
export function fetchVapidPublicKey(): Promise<VapidPublicKeyResult> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<VapidPublicKeyResult>>(
      `${NOTIFICATIONS_BASE_PATH}/push/vapid-public-key`,
    ),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/** Lista paginada de notificaciones del usuario autenticado, con filtro leídas/no leídas. */
export function useNotifications(filters: NotificationFilters) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: [...NOTIFICATIONS_QUERY_KEY, 'list', filters],
    queryFn: () => fetchNotifications(filters),
    placeholderData: keepPreviousData,
    enabled: isAuthenticated,
  });
}

/**
 * Conteo de no leídas, derivado del mismo endpoint (`unreadCount` viaja en
 * toda respuesta de `GET /api/notifications`, sin importar la página). Se
 * pide `limit: 1` porque solo interesa el contador — usado por la campanita
 * del topbar (`refetchInterval` de 60s, sección "Campanita" del Bloque 8).
 */
export function useUnreadNotificationsCount(options: { refetchInterval?: number } = {}) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const query = useQuery({
    queryKey: [...NOTIFICATIONS_QUERY_KEY, 'unread-count'],
    queryFn: () => fetchNotifications({ limit: 1 }),
    refetchInterval: options.refetchInterval,
    enabled: isAuthenticated,
  });

  return { ...query, unreadCount: query.data?.unreadCount ?? 0 };
}

/** `PATCH /api/notifications/:id/read`. */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });
}

/** `PATCH /api/notifications/read-all`. */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });
}

/**
 * Mutaciones de la suscripción push del navegador (sección 9.5). Se agrupan
 * en un solo hook porque siempre se usan juntas desde `usePushNotifications`
 * (`hooks/usePushNotifications.ts`), que orquesta el flujo completo con las
 * APIs del navegador (permiso, Service Worker, `PushManager`).
 */
export function usePushSubscription() {
  const subscribeMutation = useMutation({ mutationFn: subscribePush });
  const unsubscribeMutation = useMutation({ mutationFn: unsubscribePush });

  return { subscribeMutation, unsubscribeMutation };
}
