import { Bell, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useUiStore } from '@/stores/ui.store';

/**
 * Banner no invasivo para pedir el permiso de notificaciones push tras
 * autenticarse (Bloque 8.6, sección 9.5). Se monta dentro de
 * `DashboardLayout`, así que aparece en el primer dashboard que el usuario
 * ve después de iniciar sesión (login, magic link o aceptar invitación,
 * todos terminan en una ruta privada envuelta por este layout).
 *
 * Solo se muestra si: el navegador soporta Web Push, el permiso sigue en
 * "default" (ni concedido ni denegado) y el usuario no eligió "Ahora no"
 * antes (preferencia persistida en `ui.store`, no se vuelve a insistir).
 */
function PushPermissionBanner(): JSX.Element | null {
  const { isSupported, permission, isChecking, isSubscribing, subscribe } = usePushNotifications();
  const pushPromptDismissed = useUiStore((state) => state.pushPromptDismissed);
  const dismissPushPrompt = useUiStore((state) => state.dismissPushPrompt);

  const shouldShow = isSupported && !isChecking && permission === 'default' && !pushPromptDismissed;

  if (!shouldShow) {
    return null;
  }

  const handleActivate = async (): Promise<void> => {
    try {
      const granted = await subscribe();
      if (granted) {
        toast.success('Listo, activamos tus notificaciones.');
      } else {
        toast.info('No activamos las notificaciones. Puedes activarlas luego desde tu navegador.');
      }
    } catch {
      toast.error('No pudimos activar las notificaciones. Intenta de nuevo más tarde.');
    }
  };

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Bell className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium">Activa las notificaciones</p>
          <p className="text-sm text-muted-foreground">
            Entérate al instante de pagos, alertas de mora y vencimientos de contrato.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 sm:ml-4">
        <Button type="button" variant="ghost" size="sm" onClick={dismissPushPrompt}>
          <X className="size-4" aria-hidden="true" />
          Ahora no
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={isSubscribing}
          onClick={() => void handleActivate()}
        >
          {isSubscribing ? 'Activando...' : 'Activar'}
        </Button>
      </div>
    </div>
  );
}

export default PushPermissionBanner;
