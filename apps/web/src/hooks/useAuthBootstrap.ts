import type { ApiSuccessResponse } from '@llave/shared';
import { useEffect } from 'react';
import { type AuthSessionPayload, apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Al montar la app, intenta restaurar la sesión con un refresh silencioso
 * (la cookie httpOnly `llave_refresh_token` viaja automáticamente gracias a
 * `withCredentials`). Si no hay sesión o el refresh falla, simplemente se
 * continúa como usuario anónimo, sin mostrar ningún error.
 *
 * Devuelve `true` mientras el intento está en curso, para que el router
 * espere antes de decidir a dónde redirigir.
 */
export function useAuthBootstrap(): boolean {
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapSession(): Promise<void> {
      try {
        const { data } =
          await apiClient.post<ApiSuccessResponse<AuthSessionPayload>>('/api/auth/refresh');
        if (isMounted) {
          useAuthStore.getState().setSession(data.data.user, data.data.accessToken);
        }
      } catch {
        if (isMounted) {
          useAuthStore.getState().clearSession();
        }
      }
    }

    void bootstrapSession();

    return () => {
      isMounted = false;
    };
  }, []);

  return isBootstrapping;
}
