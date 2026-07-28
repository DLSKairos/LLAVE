import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UiState {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  /**
   * `true` si el usuario eligió "Ahora no" en el banner de activación de
   * notificaciones push (Bloque 8.6, sección 9.5). Es una preferencia de UI
   * persistida en `localStorage` — no un token de sesión, así que no viola
   * la regla 6 de la sección 11 (JWT solo en memoria) — y evita insistir con
   * el banner en cada visita mientras el permiso siga en "default".
   */
  pushPromptDismissed: boolean;
  dismissPushPrompt: () => void;
  /**
   * `true` si el usuario cerró el banner "Instala LLAVE en tu dispositivo"
   * (Bloque 14, punto 2). Mismo patrón que `pushPromptDismissed`: preferencia
   * de UI persistida en `localStorage`, no un dato de sesión.
   */
  installPromptDismissed: boolean;
  dismissInstallPrompt: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      isSidebarOpen: false,
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setSidebarOpen: (open) => set({ isSidebarOpen: open }),
      pushPromptDismissed: false,
      dismissPushPrompt: () => set({ pushPromptDismissed: true }),
      installPromptDismissed: false,
      dismissInstallPrompt: () => set({ installPromptDismissed: true }),
    }),
    {
      name: 'llave-ui-preferences',
      partialize: (state) => ({
        pushPromptDismissed: state.pushPromptDismissed,
        installPromptDismissed: state.installPromptDismissed,
      }),
    },
  ),
);
