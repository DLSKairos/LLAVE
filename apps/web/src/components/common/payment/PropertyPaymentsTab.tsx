import { formatCurrency, formatDateShort, formatPeriod, PAYMENT_STATUS } from '@llave/shared';
import { CreditCard } from 'lucide-react';
import EmptyState from '@/components/common/EmptyState';
import PaymentReceiptButton from '@/components/common/payment/PaymentReceiptButton';
import PaymentStatusBadge from '@/components/common/payment/PaymentStatusBadge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { useContracts } from '@/services/contract.service';
import { usePayments } from '@/services/payment.service';

const MAX_CONTRACTS_LOOKUP = 100;
const MAX_PAYMENTS_LOOKUP = 50;

interface PropertyPaymentsTabProps {
  propertyId: string;
}

/**
 * Tab "Pagos" del detalle de inmueble (sección 8.2/8.4): pagos del contrato
 * más reciente de este inmueble. Mismo patrón de resolución que
 * `PropertyContractTab` — `GET /api/contracts` no filtra por `propertyId`,
 * así que se resuelve del lado del cliente sobre los contratos propios.
 */
function PropertyPaymentsTab({ propertyId }: PropertyPaymentsTabProps): JSX.Element {
  const { data: contractsData, isLoading: isLoadingContracts } = useContracts({
    limit: MAX_CONTRACTS_LOOKUP,
  });
  const contract = contractsData?.items.find((item) => item.propertyId === propertyId);

  const { data: paymentsData, isLoading: isLoadingPayments } = usePayments({
    contractId: contract?.id,
    limit: MAX_PAYMENTS_LOOKUP,
  });

  const isLoading = isLoadingContracts || (Boolean(contract) && isLoadingPayments);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-14">
        <div
          role="status"
          aria-label="Cargando pagos"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (!contract) {
    return (
      <EmptyState
        icon={<CreditCard className="size-6" aria-hidden="true" />}
        title="Este inmueble no tiene contrato"
        description="Crea un contrato para este inmueble antes de poder generar cobros."
      />
    );
  }

  const payments = paymentsData?.items ?? [];

  if (payments.length === 0) {
    return (
      <EmptyState
        icon={<CreditCard className="size-6" aria-hidden="true" />}
        title="Todavía no hay cobros generados"
        description="Genera el primer cobro desde el panel de pagos para este contrato."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Período</TableHead>
          <TableHead>Monto</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Vencimiento</TableHead>
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {payments.map((payment) => (
          <TableRow key={payment.id}>
            <TableCell className="capitalize">{formatPeriod(payment.period)}</TableCell>
            <TableCell>{formatCurrency(payment.amount)}</TableCell>
            <TableCell>
              <PaymentStatusBadge status={payment.status} />
            </TableCell>
            <TableCell>{formatDateShort(payment.dueDate)}</TableCell>
            <TableCell>
              {payment.status === PAYMENT_STATUS.PAID && (
                <PaymentReceiptButton paymentId={payment.id} />
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default PropertyPaymentsTab;
