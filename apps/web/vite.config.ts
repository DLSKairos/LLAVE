import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      /**
       * Estrategia `injectManifest` en vez de la opción por defecto
       * (`generateSW`). El Bloque 8 (sección 9.5 del documento maestro)
       * requiere un Service Worker con lógica propia para Web Push: recibir
       * el evento `push` y mostrar la notificación del sistema, y manejar
       * `notificationclick` para enfocar/abrir la URL del payload.
       * `generateSW` solo permite configurar estrategias de caché de
       * Workbox y no admite agregar listeners personalizados al archivo que
       * genera. Con `injectManifest`, Workbox conserva el precaché de
       * assets (mismos `globPatterns` de antes, ahora bajo `injectManifest`)
       * pero el archivo fuente del SW es propio (`src/sw.ts`), con el
       * placeholder `self.__WB_MANIFEST` que el plugin inyecta en build.
       */
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,json}'],
      },
      // El manifest.json se mantiene como archivo estático propio en public/
      // (requisito del Bloque 1), así que se desactiva la generación
      // automática del manifest de vite-plugin-pwa para evitar duplicados.
      manifest: false,
      includeAssets: ['favicon.png', 'robots.txt', 'manifest.json', 'icons/*.png'],
      devOptions: {
        // Habilitado (Bloque 8): permite probar el registro del SW y el
        // flujo completo de Web Push en `pnpm dev`, sin depender de un build
        // de producción. `type: 'module'` es obligatorio en dev con
        // `injectManifest`, porque los módulos de Workbox son ESM.
        enabled: true,
        type: 'module',
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 6173,
  },
  /**
   * Code-splitting (Bloque 14, punto 1): se logra por ruta con `React.lazy`
   * en `router.tsx`, no con `build.rollupOptions.output.manualChunks`. Se
   * probó agregar `manualChunks` para separar React/React Router/React
   * Query en chunks de vendor propios, pero Rollup terminó arrastrando
   * `recharts` (y sus dependencias, p.ej. `react-redux`) al chunk de React
   * — un problema conocido de `manualChunks`: al asignarle un nombre fijo a
   * un módulo compartido, Rollup puede fusionar en el mismo chunk físico
   * módulos que de otra forma quedarían aislados en el chunk perezoso de
   * `/agency/reports`. El algoritmo automático de code-splitting de Vite ya
   * aísla `recharts` correctamente en su propio chunk (solo se descarga al
   * entrar a `/agency/reports`) y deja un chunk inicial bajo la meta de
   * 300kB gzip sin necesidad de configuración manual.
   */
});
