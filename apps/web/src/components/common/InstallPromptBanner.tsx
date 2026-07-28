import { Share, Smartphone, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useUiStore } from '@/stores/ui.store';

/**
 * Banner discreto para instalar la PWA (Bloque 14, punto 2): se monta en
 * `DashboardLayout`, debajo del banner de push. En Chrome/Edge/Android
 * muestra un botón "Instalar" que dispara el prompt nativo diferido; en
 * Safari de iOS/iPadOS (que no soporta `beforeinstallprompt`) muestra las
 * instrucciones manuales "Compartir → Agregar a inicio". No se muestra si
 * la app ya corre instalada, si el navegador no ofrece ninguna de las dos
 * vías, o si el usuario ya lo cerró antes (preferencia persistida en
 * `ui.store`, mismo patrón que `PushPermissionBanner`).
 */
function InstallPromptBanner(): JSX.Element | null {
  const { canPromptInstall, isIosSafari, isInstalled, promptInstall } = useInstallPrompt();
  const installPromptDismissed = useUiStore((state) => state.installPromptDismissed);
  const dismissInstallPrompt = useUiStore((state) => state.dismissInstallPrompt);

  const shouldShow = !isInstalled && !installPromptDismissed && (canPromptInstall || isIosSafari);

  if (!shouldShow) {
    return null;
  }

  const handleInstall = async (): Promise<void> => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      toast.success('Listo, instalamos LLAVE en tu dispositivo.');
    }
  };

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Smartphone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium">Instala LLAVE en tu dispositivo</p>
          {isIosSafari ? (
            <p className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
              Toca <Share className="size-3.5 shrink-0" aria-hidden="true" /> "Compartir" y luego
              "Agregar a inicio".
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Accede más rápido y recibe notificaciones sin abrir el navegador.
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 gap-2 sm:ml-4">
        <Button type="button" variant="ghost" size="sm" onClick={dismissInstallPrompt}>
          <X className="size-4" aria-hidden="true" />
          Ahora no
        </Button>
        {canPromptInstall && (
          <Button type="button" size="sm" onClick={() => void handleInstall()}>
            Instalar
          </Button>
        )}
      </div>
    </div>
  );
}

export default InstallPromptBanner;
