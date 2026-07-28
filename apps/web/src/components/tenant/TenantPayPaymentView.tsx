import {
  formatCurrency,
  formatDateLong,
  formatPeriod,
  PAYMENT_STATUS,
  type PaymentMethod,
  type PaymentStatus,
  type PaymentWithContract,
} from '@llave/shared';
import { CheckCircle2, MapPin, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import QueryErrorState from '@/components/common/QueryErrorState';
import PaymentMethodSelector from '@/components/common/payment/PaymentMethodSelector';
import PaymentReceiptButton from '@/components/common/payment/PaymentReceiptButton';
import PaymentStatusBadge from '@/components/common/payment/PaymentStatusBadge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { getApiErrorMessage } from '@/lib/api';
import { usePayment, usePayPayment } from '@/services/payment.service';

const PAYABLE_STATUSES: readonly PaymentStatus[] = [PAYMENT_STATUS.PENDING, PAYMENT_STATUS.OVERDUE];
const POLL_INTERVAL_MS = 3000;

function checkoutStorageKey(paymentId: string): string {
  return `llave:payment:${paymentId}:checkout-initiated`;
}

type Phase = 'select' | 'waiting' | 'confirmed' | 'rejected' | 'unavailable';

/**
 * El backend solo modela PENDING/PAID/OVERDUE/CANCELLED (sin un estado
 * "rechazado" explícito): al rechazar un intento, `handleWebhook` vuelve el
 * pago a PENDING y limpia `method` (ver `PaymentsService.rejectPayment`).
 * Como `pay()` sí deja `method` guardado de inmediato al iniciar el
 * checkout, la combinación local "hay un checkout iniciado" + "el método
 * volvió a null" es la señal de que el intento fue rechazado — se usa esa
 * heurística para distinguir "esperando confirmación" de "rechazado" sin
 * inventar un campo que no existe en el schema (regla absoluta #1).
 */
function derivePhase(payment: PaymentWithContract | undefined, checkoutInitiated: boolean): Phase {
  if (!payment) return 'select';
  if (payment.status === PAYMENT_STATUS.PAID) return 'confirmed';
  if (!PAYABLE_STATUSES.includes(payment.status)) return 'unavailable';
  if (!checkoutInitiated) return 'select';
  return payment.method ? 'waiting' : 'rejected';
}

/**
 * `/tenant/payments/:id/pay` (sección 8.3): resumen del cobro, selector de
 * método e integración con el checkout de ePayco (sección 9.1). El polling
 * de confirmación corre cada 3 segundos mientras el checkout esté iniciado
 * y el pago siga sin confirmarse.
 */
function TenantPayPaymentView(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | undefined>(undefined);
  const [checkoutInitiated, setCheckoutInitiated] = useState(() =>
    id ? sessionStorage.getItem(checkoutStorageKey(id)) === '1' : false,
  );

  const {
    data: payment,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = usePayment(id, {
    refetchInterval: (query) => {
      const phase = derivePhase(query.state.data, checkoutInitiated);
      return phase === 'waiting' ? POLL_INTERVAL_MS : false;
    },
  });

  const payMutation = usePayPayment();

  const phase = derivePhase(payment, checkoutInitiated);

  useEffect(() => {
    if (id && payment?.status === PAYMENT_STATUS.PAID) {
      sessionStorage.removeItem(checkoutStorageKey(id));
    }
  }, [id, payment?.status]);

  const handlePay = async (): Promise<void> => {
    if (!id || !selectedMethod) return;
    try {
      const { checkoutUrl } = await payMutation.mutateAsync({
        id,
        dto: { method: selectedMethod },
      });
      sessionStorage.setItem(checkoutStorageKey(id), '1');
      setCheckoutInitiated(true);
      window.location.assign(checkoutUrl);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos iniciar el pago. Intenta de nuevo.'));
    }
  };

  const handleRetry = (): void => {
    if (id) sessionStorage.removeItem(checkoutStorageKey(id));
    setCheckoutInitiated(false);
    setSelectedMethod(undefined);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando pago"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError || !payment) {
    return (
      <QueryErrorState
        message="No pudimos cargar este pago. Puede que no exista o no tengas acceso a él."
        onRetry={() => void refetch()}
      />
    );
  }

  const { property } = payment.contract;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">Pagar arriendo</h1>
          <PaymentStatusBadge status={payment.status} />
        </div>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          {property.name} — {property.address}, {property.city}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resumen del cobro</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Período</dt>
              <dd className="font-medium capitalize">{formatPeriod(payment.period)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Vencimiento</dt>
              <dd className="font-medium">{formatDateLong(payment.dueDate)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-muted-foreground">Monto a pagar</dt>
              <dd className="text-2xl font-semibold">{formatCurrency(payment.amount)}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {phase === 'select' && (
        <Card>
          <CardHeader>
            <CardTitle>Elige tu método de pago</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <PaymentMethodSelector
              value={selectedMethod}
              onChange={setSelectedMethod}
              disabled={payMutation.isPending}
            />
            <Button
              type="button"
              size="lg"
              disabled={!selectedMethod || payMutation.isPending}
              onClick={() => void handlePay()}
            >
              {payMutation.isPending
                ? 'Redirigiendo a la pasarela...'
                : `Pagar ${formatCurrency(payment.amount)}`}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Serás redirigido a la pasarela de pagos de ePayco para completar tu transacción.
            </p>
          </CardContent>
        </Card>
      )}

      {phase === 'waiting' && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div
              role="status"
              aria-label="Esperando confirmación del pago"
              className="size-8 animate-spin rounded-full border-4 border-muted border-t-primary"
            />
            <p className="font-medium">Esperando confirmación de tu pago</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Esto puede tardar unos segundos mientras confirmamos tu transacción con la pasarela.
              Verificamos automáticamente cada pocos segundos.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              {isFetching ? 'Actualizando...' : 'Actualizar estado'}
            </Button>
          </CardContent>
        </Card>
      )}

      {phase === 'confirmed' && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <CheckCircle2 className="size-10 text-emerald-600" aria-hidden="true" />
            <p className="font-medium">¡Pago confirmado!</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Recibimos tu pago del período {formatPeriod(payment.period)}. Ya puedes descargar tu
              recibo.
            </p>
            <div className="flex gap-2">
              <PaymentReceiptButton paymentId={payment.id} size="default" />
              <Button asChild variant="outline">
                <Link to="/tenant/payments">Volver a mis pagos</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {phase === 'rejected' && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <XCircle className="size-10 text-destructive" aria-hidden="true" />
            <p className="font-medium">Tu pago fue rechazado</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              La pasarela no pudo procesar tu transacción. Puedes intentarlo de nuevo con el mismo
              método u otro distinto.
            </p>
            <Button type="button" onClick={handleRetry}>
              Intentar de nuevo
            </Button>
          </CardContent>
        </Card>
      )}

      {phase === 'unavailable' && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="font-medium">Este pago no está disponible</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Este cobro fue cancelado o ya no puede pagarse en su estado actual.
            </p>
            <Button asChild variant="outline">
              <Link to="/tenant/payments">Volver a mis pagos</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default TenantPayPaymentView;
