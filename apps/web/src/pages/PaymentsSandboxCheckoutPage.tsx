import { APP_NAME, formatCurrency } from '@llave/shared';
import { AlertTriangle, Check, Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

/** Cliente de prueba usado solo para completar la fórmula de firma del webhook en el simulador. */
const SANDBOX_CUSTOMER_ID = 'sandbox-cliente';
/** P_KEY que usa el backend cuando `EPAYCO_P_KEY` no está configurada (ver `EpaycoService`, modo desarrollo). */
const DEV_P_KEY = 'dev';

type SimulationOutcome = 'Aceptada' | 'Rechazada';

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return toHex(digest);
}

/**
 * `/payments/sandbox-checkout` (sección 9.1, modo desarrollo): simulador del
 * checkout de ePayco. Ruta pública — en desarrollo, `EpaycoService` redirige
 * aquí en lugar de a la pasarela real cuando `EPAYCO_PUBLIC_KEY` no está
 * configurada. La confirmación real es servidor-a-servidor (el webhook), así
 * que esta pantalla nunca la dispara directamente: solo genera el comando
 * `curl` exacto para simularla manualmente.
 */
function PaymentsSandboxCheckoutPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref') ?? '';
  const paymentId = searchParams.get('paymentId') ?? '';
  const amountParam = searchParams.get('amount');
  const amount = amountParam ? Number(amountParam) : undefined;

  const [outcome, setOutcome] = useState<SimulationOutcome | null>(null);
  const [signature, setSignature] = useState<string | null>(null);

  const transactionId = useMemo(() => `TX-${ref || 'sandbox'}`, [ref]);
  const currencyCode = 'COP';
  const amountForSignature = amount ? String(amount) : '0';

  useEffect(() => {
    if (!outcome || !ref || !paymentId) {
      setSignature(null);
      return;
    }

    let cancelled = false;
    const raw = [
      SANDBOX_CUSTOMER_ID,
      DEV_P_KEY,
      ref,
      transactionId,
      amountForSignature,
      currencyCode,
    ].join('^');

    void sha256Hex(raw).then((hash) => {
      if (!cancelled) setSignature(hash);
    });

    return () => {
      cancelled = true;
    };
  }, [outcome, ref, paymentId, transactionId, amountForSignature]);

  const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

  const curlCommand = signature
    ? `curl -X POST "${apiUrl}/api/payments/epayco/webhook" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({
    x_ref_payco: ref,
    x_transaction_id: transactionId,
    x_amount: amountForSignature,
    x_currency_code: currencyCode,
    x_signature: signature,
    x_response: outcome,
    x_id_invoice: paymentId,
    p_cust_id_cliente: SANDBOX_CUSTOMER_ID,
  })}'`
    : null;

  const handleCopy = async (): Promise<void> => {
    if (!curlCommand) return;
    try {
      await navigator.clipboard.writeText(curlCommand);
      toast.success('Comando copiado al portapapeles.');
    } catch {
      toast.error('No pudimos copiar el comando. Cópialo manualmente.');
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-muted/40 px-4 py-10">
      <div className="flex w-full max-w-lg flex-col items-center gap-1 text-center">
        <span className="text-xl font-bold tracking-tight text-primary">{APP_NAME}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          <AlertTriangle className="size-3.5" aria-hidden="true" />
          Checkout simulado (ambiente de desarrollo)
        </span>
      </div>

      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Simulador del checkout de ePayco</CardTitle>
          <CardDescription>
            En producción, esta pantalla es el checkout real de ePayco alojado en su dominio. Como
            <code className="mx-1 rounded bg-muted px-1 py-0.5">EPAYCO_PUBLIC_KEY</code>
            no está configurada, LLAVE te trajo aquí para poder probar el flujo de pago completo sin
            credenciales reales.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <dl className="grid grid-cols-2 gap-3 rounded-md border p-4 text-sm">
            <div className="col-span-2">
              <dt className="text-xs text-muted-foreground">Referencia de la transacción</dt>
              <dd className="break-all font-mono font-medium">{ref || 'No recibida'}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-muted-foreground">Id del pago (LLAVE)</dt>
              <dd className="break-all font-mono font-medium">{paymentId || 'No recibido'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Monto</dt>
              <dd className="font-medium">
                {amount ? formatCurrency(amount) : 'No incluido en la URL'}
              </dd>
            </div>
          </dl>

          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant={outcome === 'Aceptada' ? 'default' : 'outline'}
              onClick={() => setOutcome('Aceptada')}
              disabled={!ref || !paymentId}
            >
              <ThumbsUp className="size-4" aria-hidden="true" />
              Simular pago exitoso
            </Button>
            <Button
              type="button"
              variant={outcome === 'Rechazada' ? 'destructive' : 'outline'}
              onClick={() => setOutcome('Rechazada')}
              disabled={!ref || !paymentId}
            >
              <ThumbsDown className="size-4" aria-hidden="true" />
              Simular rechazo
            </Button>
          </div>

          {(!ref || !paymentId) && (
            <p className="text-center text-xs text-destructive">
              Esta URL no incluye los parámetros "ref" y "paymentId" esperados del checkout.
            </p>
          )}

          {outcome && (
            <div className="flex flex-col gap-2 rounded-md border border-dashed p-4">
              <p className="text-sm font-medium">
                {outcome === 'Aceptada'
                  ? 'Comando para confirmar el pago (webhook "Aceptada")'
                  : 'Comando para rechazar el pago (webhook "Rechazada")'}
              </p>
              <p className="text-xs text-muted-foreground">
                La confirmación real de ePayco ocurre servidor-a-servidor: este botón no llama al
                webhook por ti. Copia y ejecuta este comando en tu terminal (con el backend
                corriendo) para simular la llamada que haría ePayco.
              </p>
              <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 font-mono text-xs">
                {curlCommand ?? 'Calculando firma...'}
              </pre>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => void handleCopy()}
                disabled={!curlCommand}
              >
                <Copy className="size-4" aria-hidden="true" />
                Copiar comando
              </Button>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Check className="size-3.5 shrink-0" aria-hidden="true" />
                Asume que <code className="rounded bg-background px-1 py-0.5">EPAYCO_P_KEY</code> no
                está configurada (P_KEY = "{DEV_P_KEY}" en modo desarrollo).
              </p>
            </div>
          )}

          <Button asChild variant="ghost" className="self-center">
            <Link to="/tenant/payments">Volver a mis pagos</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

export default PaymentsSandboxCheckoutPage;
