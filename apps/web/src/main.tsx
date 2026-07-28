import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import App from '@/App';
import { TooltipProvider } from '@/components/ui/Tooltip';
import { queryClient } from '@/lib/query-client';
import '@/index.css';

// Actualización del Service Worker (Bloque 14): el SW usa `skipWaiting()` +
// `clientsClaim()`, así que una versión nueva toma control de las pestañas ya
// abiertas apenas se activa. Sin este manejo, el bundle antiguo seguiría
// ejecutándose contra un SW nuevo que ya purgó del precaché los chunks viejos,
// y una navegación `React.lazy` a una ruta aún no visitada pediría un chunk
// inexistente (404 → pantalla en blanco). Al detectar el cambio de controlador
// recargamos una sola vez para servir el bundle nuevo completo. El guard de
// `controller` evita recargar en la primerísima instalación (cuando la página
// todavía no tenía ningún SW controlándola).
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let hasReloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hasReloaded) return;
    hasReloaded = true;
    window.location.reload();
  });
}

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('No se encontró el elemento raíz #root en index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200}>
        <App />
        <Toaster richColors position="top-right" closeButton />
      </TooltipProvider>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  </StrictMode>,
);
