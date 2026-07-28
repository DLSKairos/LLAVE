import { useSyncExternalStore } from 'react';

/**
 * Estado de conexión del navegador (Bloque 14, punto 5). Se suscribe a los
 * eventos `online`/`offline` de `window` con `useSyncExternalStore` para que el
 * valor sea consistente entre renders concurrentes. Devuelve `true` cuando hay
 * conexión y `false` cuando el navegador está sin red.
 */
function subscribe(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

function getSnapshot(): boolean {
  return navigator.onLine;
}

export function useOnlineStatus(): boolean {
  // `getServerSnapshot` devuelve `true` (asumimos conexión) para el render
  // inicial; en el cliente se corrige de inmediato con el valor real.
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}
