import { create } from 'zustand';
import type { UserPublic } from '@llave/shared';

interface AuthState {
  user: UserPublic | null;
  /**
   * El access token vive únicamente en memoria (nunca en localStorage), tal
   * como exige la regla 6 de la sección 11 del documento maestro. El
   * refresh token vive en una cookie httpOnly manejada por el backend.
   */
  accessToken: string | null;
  isAuthenticated: boolean;
  /**
   * `true` mientras la app intenta restaurar la sesión al arrancar (llamada
   * silenciosa a /auth/refresh). Mientras sea `true`, el router no debe
   * decidir todavía si redirige a /login o al dashboard.
   */
  isBootstrapping: boolean;
  setSession: (user: UserPublic, accessToken: string) => void;
  clearSession: () => void;
  finishBootstrap: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isBootstrapping: true,
  setSession: (user, accessToken) =>
    set({ user, accessToken, isAuthenticated: true, isBootstrapping: false }),
  clearSession: () =>
    set({ user: null, accessToken: null, isAuthenticated: false, isBootstrapping: false }),
  finishBootstrap: () => set({ isBootstrapping: false }),
}));
