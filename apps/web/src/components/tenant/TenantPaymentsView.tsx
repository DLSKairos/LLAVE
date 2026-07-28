import {
  formatCurrency,
  formatDateShort,
  formatPeriod,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS,
  PAYMENT_STATUS_LABELS,
  type PaymentStatus,
} from '@llave/shared';
import { CreditCard, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import QueryErrorState from '@/components/common/QueryErrorState';
import PaymentReceiptButton from '@/components/common/payment/PaymentReceiptButton';
import PaymentStatusBadge from '@/components/common/payment/PaymentStatusBadge';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { usePayments } from '@/services/payment.service';

const PAGE_SIZE = 12;
const ALL_VALUE = 'ALL';
const PAYABLE_STATUSES: readonly PaymentStatus[] = [PAYMENT_STATUS.PENDING, PAYMENT_STATUS.OVERDUE];

/** `/tenant/payments` (sección 8.3): historial completo de pagos con recibos descargables. */
function TenantPaymentsView(): JSX.Element {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<{ status?: PaymentStatus; page: number }>({ page: 1 });

  const { data, isLoading, isError, refetch } = usePayments({ ...filters, limit: PAGE_SIZE });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Mis pagos</h1>
        <p className="text-sm text-muted-foreground">
          Historial completo de tus pagos de arriendo, con recibos descargables.
        </p>
      </div>

      <Select
        value={filters.status ?? ALL_VALUE}
        onValueChange={(next) =>
          setFilters({ page: 1, status: next === ALL_VALUE ? undefined : (next as PaymentStatus) })
        }
      >
        <SelectTrigger aria-label="Filtrar por estado del pago" className="sm:max-w-xs">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>Todos los estados</SelectItem>
          {Object.values(PAYMENT_STATUS).map((status) => (
            <SelectItem key={status} value={status}>
              {PAYMENT_STATUS_LABELS[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div
            role="status"
            aria-label="Cargando pagos"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </div>
      ) : isError ? (
        <QueryErrorState message="No pudimos cargar tus pagos." onRetry={() => void refetch()} />
      ) : data && data.items.length > 0 ? (
        <div className="flex flex-col gap-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Período</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead>Método</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="capitalize">{formatPeriod(payment.period)}</TableCell>
                  <TableCell className="font-medium">{formatCurrency(payment.amount)}</TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={payment.status} />
                  </TableCell>
                  <TableCell>{formatDateShort(payment.dueDate)}</TableCell>
                  <TableCell>
                    {payment.method ? PAYMENT_METHOD_LABELS[payment.method] : '—'}
                  </TableCell>
                  <TableCell>
                    {PAYABLE_STATUSES.includes(payment.status) && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => navigate(`/tenant/payments/${payment.id}/pay`)}
                      >
                        <Wallet className="size-4" aria-hidden="true" />
                        Pagar
                      </Button>
                    )}
                    {payment.status === PAYMENT_STATUS.PAID && (
                      <PaymentReceiptButton paymentId={payment.id} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            itemsLabel={data.total === 1 ? 'pago' : 'pagos'}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        </div>
      ) : (
        <EmptyState
          icon={<CreditCard className="size-6" aria-hidden="true" />}
          title="Todavía no tienes pagos"
          description="Cuando tu arrendador genere el cobro del mes, lo verás aquí para pagarlo."
        />
      )}
    </div>
  );
}

export default TenantPaymentsView;
