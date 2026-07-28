import {
  formatCurrency,
  formatDateShort,
  formatPeriod,
  PAYMENT_STATUS,
  PAYMENT_STATUS_LABELS,
  type PaymentStatus,
} from '@llave/shared';
import { AlertTriangle, CheckCircle2, Clock3, CreditCard } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import GenerateBulkPaymentDialog from '@/components/common/payment/GenerateBulkPaymentDialog';
import GeneratePaymentDialog from '@/components/common/payment/GeneratePaymentDialog';
import PaymentReceiptButton from '@/components/common/payment/PaymentReceiptButton';
import PaymentStatusBadge from '@/components/common/payment/PaymentStatusBadge';
import Pagination from '@/components/common/Pagination';
import QueryErrorState from '@/components/common/QueryErrorState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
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
import { useContract, useContracts } from '@/services/contract.service';
import { usePayments } from '@/services/payment.service';
import { useProperty } from '@/services/property.service';
import { useUser } from '@/services/user.service';

const ALL_VALUE = 'ALL';
const PAGE_SIZE = 10;
/** Límite alto: se necesita el total del período completo (no solo una página) para las 3 tarjetas de indicadores. */
const PERIOD_LOOKUP_LIMIT = 500;
const MAX_CONTRACTS_LOOKUP = 500;

function currentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

interface PaymentsManagementViewProps {
  /** `/landlord` o `/agency`, según el rol de quien vea el panel. */
  basePath: string;
  /** Solo `true` para AGENCY_ADMIN — habilita el botón "Generar cobros masivos". */
  allowBulkGenerate: boolean;
}

interface PaymentSubjectCellProps {
  contractId: string;
  tenantId: string;
  /** `/landlord` o `/agency`, para enlazar al detalle del inmueble. */
  basePath: string;
}

/** Inmueble + arrendatario de un pago, resueltos a partir del contrato (que ya trae el inmueble embebido). */
function PaymentSubjectCell({
  contractId,
  tenantId,
  basePath,
}: PaymentSubjectCellProps): JSX.Element {
  const { data: contract } = useContract(contractId);
  const { data: tenant } = useUser(tenantId);

  return (
    <div className="flex flex-col">
      {contract ? (
        <Link
          to={`${basePath}/properties/${contract.propertyId}`}
          className="font-medium hover:underline"
        >
          {contract.property.name}
        </Link>
      ) : (
        <span className="font-medium">Cargando...</span>
      )}
      <span className="text-xs text-muted-foreground">{tenant?.name ?? 'Cargando...'}</span>
    </div>
  );
}

interface PropertyFilterOptionProps {
  propertyId: string;
}

/** Nombre del inmueble usado como etiqueta del filtro (los contratos solo traen el `propertyId`). */
function PropertyFilterOption({ propertyId }: PropertyFilterOptionProps): JSX.Element {
  const { data: property } = useProperty(propertyId);
  return <SelectItem value={propertyId}>{property?.name ?? 'Cargando...'}</SelectItem>;
}

/**
 * `/landlord/payments` y `/agency/payments` (sección 8.2/8.4): indicadores
 * del período, filtros (mes, estado, inmueble) y tabla de pagos. Los
 * indicadores y el filtro de inmueble se calculan del lado del cliente
 * sobre los pagos del período seleccionado, ya que `GET /api/payments` no
 * soporta filtrar por inmueble directamente (solo por `contractId`).
 */
function PaymentsManagementView({
  basePath,
  allowBulkGenerate,
}: PaymentsManagementViewProps): JSX.Element {
  const [period, setPeriod] = useState(currentPeriod());
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | undefined>(undefined);
  const [propertyFilter, setPropertyFilter] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  const {
    data: paymentsData,
    isLoading,
    isError,
    refetch,
  } = usePayments({ period, limit: PERIOD_LOOKUP_LIMIT });
  const { data: contractsData } = useContracts({ limit: MAX_CONTRACTS_LOOKUP });

  const contractPropertyMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const contract of contractsData?.items ?? []) {
      map.set(contract.id, contract.propertyId);
    }
    return map;
  }, [contractsData]);

  const propertyOptions = useMemo(
    () => Array.from(new Set((contractsData?.items ?? []).map((contract) => contract.propertyId))),
    [contractsData],
  );

  const periodPayments = useMemo(() => paymentsData?.items ?? [], [paymentsData]);

  const totals = useMemo(() => {
    return periodPayments.reduce(
      (acc, payment) => {
        if (payment.status === PAYMENT_STATUS.PAID) acc.received += payment.amount;
        if (payment.status === PAYMENT_STATUS.PENDING) acc.pending += payment.amount;
        if (payment.status === PAYMENT_STATUS.OVERDUE) acc.overdue += payment.amount;
        return acc;
      },
      { received: 0, pending: 0, overdue: 0 },
    );
  }, [periodPayments]);

  const filteredPayments = useMemo(() => {
    return periodPayments.filter((payment) => {
      if (statusFilter && payment.status !== statusFilter) return false;
      if (propertyFilter && contractPropertyMap.get(payment.contractId) !== propertyFilter)
        return false;
      return true;
    });
  }, [periodPayments, statusFilter, propertyFilter, contractPropertyMap]);

  const totalFiltered = filteredPayments.length;
  const pagedPayments = filteredPayments.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handlePeriodChange = (next: string): void => {
    setPeriod(next);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Pagos</h1>
          <p className="text-sm text-muted-foreground">
            Gestiona los cobros mensuales de tus contratos e indicadores de cartera.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GeneratePaymentDialog />
          {allowBulkGenerate && <GenerateBulkPaymentDialog />}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Recibido este período
            </CardTitle>
            <CheckCircle2 className="size-4 text-emerald-600" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(totals.received)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pendiente</CardTitle>
            <Clock3 className="size-4 text-amber-600" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(totals.pending)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">En mora</CardTitle>
            <AlertTriangle className="size-4 text-destructive" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(totals.overdue)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1.5">
          <label
            className="text-xs font-medium text-muted-foreground"
            htmlFor="payments-period-filter"
          >
            Período
          </label>
          <input
            id="payments-period-filter"
            type="month"
            value={period}
            onChange={(event) => handlePeriodChange(event.target.value)}
            className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">Estado</label>
          <Select
            value={statusFilter ?? ALL_VALUE}
            onValueChange={(next) => {
              setStatusFilter(next === ALL_VALUE ? undefined : (next as PaymentStatus));
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por estado del pago" className="sm:w-48">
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
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">Inmueble</label>
          <Select
            value={propertyFilter ?? ALL_VALUE}
            onValueChange={(next) => {
              setPropertyFilter(next === ALL_VALUE ? undefined : next);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por inmueble" className="sm:w-56">
              <SelectValue placeholder="Inmueble" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>Todos los inmuebles</SelectItem>
              {propertyOptions.map((propertyId) => (
                <PropertyFilterOption key={propertyId} propertyId={propertyId} />
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div
            role="status"
            aria-label="Cargando pagos"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </div>
      ) : isError ? (
        <QueryErrorState
          message="No pudimos cargar los pagos de este período."
          onRetry={() => void refetch()}
        />
      ) : pagedPayments.length > 0 ? (
        <div className="flex flex-col gap-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Período</TableHead>
                <TableHead>Inmueble / Arrendatario</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagedPayments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="capitalize">{formatPeriod(payment.period)}</TableCell>
                  <TableCell>
                    <PaymentSubjectCell
                      contractId={payment.contractId}
                      tenantId={payment.tenantId}
                      basePath={basePath}
                    />
                  </TableCell>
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
          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={totalFiltered}
            itemsLabel={totalFiltered === 1 ? 'pago' : 'pagos'}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon={<CreditCard className="size-6" aria-hidden="true" />}
          title="No hay pagos para este período"
          description="Genera el cobro del mes para tus contratos activos, o ajusta los filtros seleccionados."
        />
      )}
    </div>
  );
}

export default PaymentsManagementView;
