import { useCallback, useEffect, useState } from 'react';

/**
 * Evento no estándar del navegador (Chrome/Edge/Android) que se dispara
 * cuando la PWA cumple los criterios de instalabilidad. No forma parte de
 * `lib.dom.d.ts` todavía, así que se tipa manualmente.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

interface UseInstallPromptResult {
  /**
   * `true` cuando hay un `beforeinstallprompt` diferido listo para
   * mostrarse (Chrome/Edge/Android) — habilita el botón "Instalar" del
   * banner.
   */
  canPromptInstall: boolean;
  /**
   * `true` en Safari de iOS/iPadOS, que nunca dispara `beforeinstallprompt`:
   * el banner debe mostrar instrucciones manuales ("Compartir → Agregar a
   * inicio") en vez de un botón.
   */
  isIosSafari: boolean;
  /** `true` si la app ya corre instalada (modo standalone) — el banner no debe mostrarse. */
  isInstalled: boolean;
  /** Dispara el prompt nativo de instalación. Solo tiene efecto si `canPromptInstall` es `true`. */
  promptInstall: () => Promise<InstallOutcome>;
}

function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const isStandaloneDisplayMode =
    window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  // `navigator.standalone` es la forma histórica de Safari/iOS de exponer lo mismo.
  const isIosStandalone = (navigator as { standalone?: boolean }).standalone === true;
  return isStandaloneDisplayMode || isIosStandalone;
}

function detectIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const userAgent = navigator.userAgent;
  const isIosDevice = /iPad|iPhone|iPod/.test(userAgent) && !('MSStream' in window);
  // Excluye navegadores de terceros en iOS que incluyen "Safari" en el UA
  // (Chrome/Firefox/Edge en iOS también lo hacen) — solo el propio Safari
  // dispara la instalación vía "Compartir → Agregar a inicio".
  const isThirdPartyIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent);
  return isIosDevice && !isThirdPartyIosBrowser;
}

/**
 * Orquesta el "Agregar a inicio" de la PWA (Bloque 14, punto 2, sección 10):
 * captura el evento `beforeinstallprompt` (Chrome/Edge/Android) para
 * mostrarlo bajo demanda en vez del prompt automático del navegador, y
 * detecta Safari de iOS (que no soporta ese evento) para que el banner
 * muestre instrucciones manuales en su lugar. Se limpia solo tras
 * `appinstalled` o cuando el usuario ya tiene la app instalada.
 */
export function useInstallPrompt(): UseInstallPromptResult {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(detectStandaloneMode);

  useEffect(() => {
    if (isInstalled) return;

    const handleBeforeInstallPrompt = (event: Event): void => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = (): void => {
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [isInstalled]);

  const promptInstall = useCallback(async (): Promise<InstallOutcome> => {
    if (!deferredPrompt) return 'unavailable';

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    return outcome;
  }, [deferredPrompt]);

  return {
    canPromptInstall: deferredPrompt !== null,
    isIosSafari: !isInstalled && detectIosSafari(),
    isInstalled,
    promptInstall,
  };
}
