import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

/**
 * Aviso global de estado offline (Bloque 14, punto 5). Mientras el navegador no
 * tenga conexión, muestra una franja fija en la parte superior para que el
 * usuario entienda por qué las acciones fallan o los datos no se actualizan. El
 * fallback de navegación (`offline.html`) solo cubre recargas completas; este
 * banner cubre la navegación dentro de la SPA.
 */
function OfflineBanner(): JSX.Element | null {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 bg-destructive px-4 py-2 text-center text-sm font-medium text-destructive-foreground"
    >
      <WifiOff className="size-4 shrink-0" aria-hidden="true" />
      <span>Sin conexión. Revisa tu internet; algunos datos pueden estar desactualizados.</span>
    </div>
  );
}

export default OfflineBanner;
