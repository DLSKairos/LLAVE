import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import type { ApiSuccessResponse, UserPublic } from '@llave/shared';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Cliente HTTP base para todas las llamadas al API de LLAVE.
 * `withCredentials` permite el envío/recepción de la cookie httpOnly del
 * refresh token (ver sección 11, regla 6 del documento maestro): el
 * accessToken solo vive en memoria (Zustand) y viaja como Bearer token.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/** Forma de la respuesta al iniciar/renovar sesión (login, refresh, magic link). */
export interface AuthSessionPayload {
  user: UserPublic;
  accessToken: string;
}

/**
 * Endpoints del flujo de autenticación que NUNCA deben disparar el
 * mecanismo de refresh automático ante un 401: o bien son el propio
 * refresh (evita bucles infinitos), o son intentos explícitos del usuario
 * (login, registro, magic link, recuperación de contraseña) donde un 401
 * significa credenciales inválidas, no una sesión expirada.
 */
const AUTH_FLOW_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/magic-link/request',
  '/auth/magic-link/verify',
  '/auth/forgot-password',
  '/auth/reset-password',
];

function isAuthFlowRequest(url: string | undefined): boolean {
  if (!url) return false;
  return AUTH_FLOW_PATHS.some((path) => url.includes(path));
}

// ─── Interceptor de request: adjunta el accessToken vigente ────────────────

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

// ─── Interceptor de response: refresca la sesión ante un 401 ───────────────

interface RetryableRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function resolveQueue(token: string): void {
  pendingQueue.forEach(({ resolve }) => resolve(token));
  pendingQueue = [];
}

function rejectQueue(error: unknown): void {
  pendingQueue.forEach(({ reject }) => reject(error));
  pendingQueue = [];
}

/** Limpia la sesión local y redirige al login. Se usa cuando el refresh falla. */
function handleSessionExpired(): void {
  useAuthStore.getState().clearSession();
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.assign('/login');
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    const shouldAttemptRefresh =
      error.response?.status === 401 &&
      originalRequest !== undefined &&
      !originalRequest._retry &&
      !isAuthFlowRequest(originalRequest.url);

    if (!shouldAttemptRefresh) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      // Ya hay un refresh en curso: se encola esta petición y se reintenta
      // cuando el refresh termine, en vez de disparar refreshes en paralelo.
      return new Promise<string>((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers = { ...originalRequest.headers, Authorization: `Bearer ${token}` };
        return apiClient(originalRequest);
      });
    }

    isRefreshing = true;

    try {
      const { data } =
        await apiClient.post<ApiSuccessResponse<AuthSessionPayload>>('/api/auth/refresh');
      const { user, accessToken } = data.data;
      useAuthStore.getState().setSession(user, accessToken);
      resolveQueue(accessToken);

      originalRequest.headers = {
        ...originalRequest.headers,
        Authorization: `Bearer ${accessToken}`,
      };
      return await apiClient(originalRequest);
    } catch (refreshError) {
      rejectQueue(refreshError);
      handleSessionExpired();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

/** Extrae el mensaje de error amigable del formato estándar del API. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: string } | undefined;
    if (data?.error) {
      return data.error;
    }
  }
  return fallback;
}
