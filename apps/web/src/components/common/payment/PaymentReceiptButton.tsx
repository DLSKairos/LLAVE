import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api';
import { usePaymentReceiptUrl } from '@/services/payment.service';

interface PaymentReceiptButtonProps {
  paymentId: string;
  size?: 'default' | 'sm';
}

/**
 * Botón "Descargar recibo": pide la URL firmada del PDF (`GET /:id/receipt`)
 * y la abre en una pestaña nueva. Reutilizado en el historial del
 * arrendatario, el panel del arrendador/inmobiliaria y el tab "Pagos" del
 * inmueble.
 */
function PaymentReceiptButton({ paymentId, size = 'sm' }: PaymentReceiptButtonProps): JSX.Element {
  const receiptUrlMutation = usePaymentReceiptUrl();

  const handleClick = async (): Promise<void> => {
    try {
      const { url } = await receiptUrlMutation.mutateAsync(paymentId);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos abrir el recibo de este pago.'));
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      onClick={() => void handleClick()}
      disabled={receiptUrlMutation.isPending}
    >
      <Download className="size-4" aria-hidden="true" />
      {receiptUrlMutation.isPending ? 'Abriendo...' : 'Recibo'}
    </Button>
  );
}

export default PaymentReceiptButton;
