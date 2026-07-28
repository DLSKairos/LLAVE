import { useCallback, useEffect, useState } from 'react';
import { toSubscriptionPayload, urlBase64ToUint8Array } from '@/lib/push.utils';
import { fetchVapidPublicKey, usePushSubscription } from '@/services/notification.service';

export type PushPermissionState = NotificationPermission | 'unsupported';

interface UsePushNotificationsResult {
  /** `false` si el navegador no soporta Service Worker, Push API o Notification API. */
  isSupported: boolean;
  /** Estado del permiso del navegador: 'default' | 'granted' | 'denied' | 'unsupported'. */
  permission: PushPermissionState;
  /** `true` mientras hay una suscripción activa registrada en este navegador. */
  isSubscribed: boolean;
  /** `true` mientras se resuelve el estado inicial de la suscripción. */
  isChecking: boolean;
  /** `true` mientras se solicita el permiso y/o se registra la suscripción. */
  isSubscribing: boolean;
  /** Pide permiso (si hace falta) y registra la suscripción push en el backend. */
  subscribe: () => Promise<boolean>;
  /** Cancela la suscripción push actual, en el navegador y en el backend. */
  unsubscribe: () => Promise<void>;
}

function detectSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/**
 * Orquesta el flujo completo de Web Push del frontend (sección 9.5 del
 * documento maestro):
 *   1. Detecta soporte del navegador y el permiso actual.
 *   2. `subscribe()`: solicita permiso → obtiene la VAPID pública del
 *      backend → `pushManager.subscribe()` → registra la suscripción en
 *      `POST /api/notifications/push/subscribe`.
 *   3. `unsubscribe()`: cancela la suscripción del navegador y la elimina
 *      del backend con `DELETE /api/notifications/push/unsubscribe`.
 */
export function usePushNotifications(): UsePushNotificationsResult {
  const isSupported = detectSupport();
  const [permission, setPermission] = useState<PushPermissionState>(() =>
    isSupported ? Notification.permission : 'unsupported',
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isChecking, setIsChecking] = useState(isSupported);
  const { subscribeMutation, unsubscribeMutation } = usePushSubscription();

  useEffect(() => {
    if (!isSupported) {
      setIsChecking(false);
      return;
    }

    let isMounted = true;

    async function checkExistingSubscription(): Promise<void> {
      try {
        const registration = await navigator.serviceWorker.ready;
        const existing = await registration.pushManager.getSubscription();
        if (isMounted) {
          setIsSubscribed(Boolean(existing));
        }
      } catch {
        if (isMounted) {
          setIsSubscribed(false);
        }
      } finally {
        if (isMounted) {
          setIsChecking(false);
        }
      }
    }

    void checkExistingSubscription();

    return () => {
      isMounted = false;
    };
  }, [isSupported]);

  const subscribe = useCallback(async (): Promise<boolean> => {
    if (!isSupported) return false;

    let currentPermission = Notification.permission;
    if (currentPermission === 'default') {
      currentPermission = await Notification.requestPermission();
      setPermission(currentPermission);
    }

    if (currentPermission !== 'granted') {
      return false;
    }

    const registration = await navigator.serviceWorker.ready;
    const { publicKey } = await fetchVapidPublicKey();

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });

    await subscribeMutation.mutateAsync(toSubscriptionPayload(subscription));
    setIsSubscribed(true);
    return true;
  }, [isSupported, subscribeMutation]);

  const unsubscribe = useCallback(async (): Promise<void> => {
    if (!isSupported) return;

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      setIsSubscribed(false);
      return;
    }

    const { endpoint } = toSubscriptionPayload(subscription);
    await subscription.unsubscribe();
    await unsubscribeMutation.mutateAsync({ endpoint });
    setIsSubscribed(false);
  }, [isSupported, unsubscribeMutation]);

  return {
    isSupported,
    permission,
    isSubscribed,
    isChecking,
    isSubscribing: subscribeMutation.isPending,
    subscribe,
    unsubscribe,
  };
}
