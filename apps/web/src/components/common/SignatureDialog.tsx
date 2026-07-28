import type { SignatureGps } from '@llave/shared';
import { Eraser, PenLine } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import SignaturePadLib from 'signature_pad';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import FormError from '@/components/common/FormError';
import { getApiErrorMessage } from '@/lib/api';

const GEOLOCATION_TIMEOUT_MS = 8000;
const FALLBACK_GPS: SignatureGps = { lat: 0, lng: 0 };

/**
 * Pide la ubicación del navegador (sección 9, Bloque 5). Si el usuario la
 * niega, el navegador no la soporta, o se agota el tiempo, se usa
 * `{lat:0, lng:0}` como respaldo y se avisa con un toast — la firma nunca
 * debe bloquearse por no tener GPS.
 */
function requestGps(): Promise<SignatureGps> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve(FALLBACK_GPS);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => {
        toast.warning('No pudimos obtener tu ubicación. La firma se registrará sin GPS.');
        resolve(FALLBACK_GPS);
      },
      { timeout: GEOLOCATION_TIMEOUT_MS },
    );
  });
}

interface SignatureDialogProps {
  triggerLabel: string;
  triggerVariant?: 'default' | 'outline';
  dialogTitle: string;
  dialogDescription: string;
  /** Debe lanzar (throw) si la firma falla, para mostrar el error en el modal. */
  onSign: (payload: { signatureSvg: string; gps: SignatureGps }) => Promise<unknown>;
  successMessage: string;
  disabled?: boolean;
  trigger?: ReactNode;
}

/**
 * Modal de firma biométrica (Signature Pad): canvas responsive, limpiar,
 * confirmar. Al confirmar exporta el trazo como SVG y solicita GPS antes de
 * llamar a `onSign`. Reutilizado en el detalle de contrato del arrendador y
 * en `/tenant/contract`.
 */
function SignatureDialog({
  triggerLabel,
  triggerVariant = 'default',
  dialogTitle,
  dialogDescription,
  onSign,
  successMessage,
  disabled = false,
  trigger,
}: SignatureDialogProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const padRef = useRef<SignaturePadLib | null>(null);

  useEffect(() => {
    if (!open) {
      padRef.current?.off();
      padRef.current = null;
      return;
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeCanvas = (): void => {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const { width } = container.getBoundingClientRect();
      canvas.width = width * ratio;
      canvas.height = 200 * ratio;
      canvas.style.width = `${width}px`;
      canvas.style.height = '200px';
      canvas.getContext('2d')?.scale(ratio, ratio);
      padRef.current?.clear();
    };

    const pad = new SignaturePadLib(canvas, { backgroundColor: 'rgb(255, 255, 255)' });
    pad.addEventListener('endStroke', () => setIsEmpty(pad.isEmpty()));
    padRef.current = pad;

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    setIsEmpty(true);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      pad.off();
    };
  }, [open]);

  const handleClear = (): void => {
    padRef.current?.clear();
    setIsEmpty(true);
  };

  const handleConfirm = async (): Promise<void> => {
    const pad = padRef.current;
    if (!pad || pad.isEmpty()) {
      setErrorMessage('Dibuja tu firma antes de confirmar.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const signatureSvg = pad.toSVG();
      const gps = await requestGps();
      await onSign({ signatureSvg, gps });
      toast.success(successMessage);
      setOpen(false);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos registrar tu firma. Intenta de nuevo.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setErrorMessage(null);
        }
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button type="button" variant={triggerVariant} disabled={disabled}>
            <PenLine className="size-4" aria-hidden="true" />
            {triggerLabel}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>

        <FormError message={errorMessage} />

        <div ref={containerRef} className="w-full overflow-hidden rounded-md border bg-white">
          <canvas ref={canvasRef} className="block h-[200px] w-full touch-none" />
        </div>
        <p className="text-xs text-muted-foreground">
          Firma con el dedo o el mouse dentro del recuadro. Registraremos también tu ubicación y la
          fecha para dar validez a la firma.
        </p>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
            disabled={isSubmitting || isEmpty}
          >
            <Eraser className="size-4" aria-hidden="true" />
            Limpiar
          </Button>
          <Button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isSubmitting || isEmpty}
          >
            {isSubmitting ? 'Firmando...' : 'Confirmar firma'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default SignatureDialog;
