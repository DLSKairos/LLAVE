import {
  CONTRACT_STATUS,
  daysUntil,
  formatCurrency,
  formatDateShort,
  formatPeriod,
  MAINTENANCE_STATUS,
  PAYMENT_STATUS,
  SERVICE_BILL_STATUS,
  SERVICE_TYPE_LABELS,
  type ContractStatus,
} from '@llave/shared';
import { CheckCircle2, CreditCard, Droplets, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import QueryErrorState from '@/components/common/QueryErrorState';
import MaintenanceReportCard from '@/components/common/maintenance/MaintenanceReportCard';
import PaymentStatusBadge from '@/components/common/payment/PaymentStatusBadge';
import ServiceTypeIcon from '@/components/common/service-bill/ServiceTypeIcon';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useContracts } from '@/services/contract.service';
import { useMaintenanceRequests } from '@/services/maintenance.service';
import { usePayments } from '@/services/payment.service';
import { useServiceBill, useServiceBillsByProperty } from '@/services/service-bill.service';
import { useAuthStore } from '@/stores/auth.store';

const RECENT_PAYMENTS_COUNT = 3;
const DASHBOARD_PAYMENTS_LOOKUP = 50;
const DASHBOARD_SERVICE_BILLS_LOOKUP = 20;
const DASHBOARD_MAINTENANCE_LOOKUP = 20;
const MAX_ALERTS_SHOWN = 3;
const MAX_ACTIVE_MAINTENANCE_SHOWN = 3;
const MAX_CONTRACTS_LOOKUP = 50;
const BILLABLE_STATUSES: readonly ContractStatus[] = [
  CONTRACT_STATUS.ACTIVE,
  CONTRACT_STATUS.EXPIRING_SOON,
];

/** `/tenant/dashboard` (sección 8.3): próximo pago, estado del mes e historial reciente. */
function TenantDashboardView(): JSX.Element {
  const { data, isLoading, isError, refetch } = usePayments({ limit: DASHBOARD_PAYMENTS_LOOKUP });
  const payments = data?.items ?? [];

  const pendingPayments = payments
    .filter(
      (payment) =>
        payment.status === PAYMENT_STATUS.PENDING || payment.status === PAYMENT_STATUS.OVERDUE,
    )
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  const nextPayment = pendingPayments[0];

  const recentPayments = [...payments]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, RECENT_PAYMENTS_COUNT);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando panel"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError) {
    return <QueryErrorState message="No pudimos cargar tu panel." onRetry={() => void refetch()} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Panel del arrendatario</h1>
        <p className="text-sm text-muted-foreground">
          Aquí verás tu próximo pago, servicios y mantenimiento de tu inmueble.
        </p>
      </div>

      {nextPayment ? (
        <Card>
          <CardHeader>
            <CardTitle>Tu próximo pago</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground capitalize">
                  Período {formatPeriod(nextPayment.period)} · vence{' '}
                  {formatDateShort(nextPayment.dueDate)}
                </p>
                <p className="text-3xl font-semibold">{formatCurrency(nextPayment.amount)}</p>
              </div>
              <PaymentMonthStatus
                dueDate={nextPayment.dueDate}
                isOverdue={nextPayment.status === PAYMENT_STATUS.OVERDUE}
              />
            </div>
            <Button asChild size="lg" className="sm:self-start">
              <Link to={`/tenant/payments/${nextPayment.id}/pay`}>
                <CreditCard className="size-4" aria-hidden="true" />
                Pagar ahora
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <CheckCircle2 className="size-8 text-emerald-600" aria-hidden="true" />
            <p className="font-medium">Estás al día ✓</p>
            <p className="text-sm text-muted-foreground">No tienes pagos pendientes por ahora.</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Historial reciente</CardTitle>
        </CardHeader>
        <CardContent>
          {recentPayments.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="size-6" aria-hidden="true" />}
              title="Todavía no tienes pagos"
              description="Cuando tu arrendador genere tu primer cobro, lo verás aquí."
            />
          ) : (
            <ul className="flex flex-col divide-y">
              {recentPayments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium capitalize">{formatPeriod(payment.period)}</p>
                    <p className="text-xs text-muted-foreground">
                      Vence {formatDateShort(payment.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{formatCurrency(payment.amount)}</span>
                    <PaymentStatusBadge status={payment.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Button asChild variant="link" className="mt-2 px-0">
            <Link to="/tenant/payments">Ver todos mis pagos</Link>
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Droplets className="size-4" aria-hidden="true" />
              Alertas de servicios
            </CardTitle>
          </CardHeader>
          <CardContent>
            <TenantServiceAlerts />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wrench className="size-4" aria-hidden="true" />
              Reportes activos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <TenantActiveMaintenanceReports />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** Reportes de mantenimiento del arrendatario que aún no están resueltos (sección 8.3). */
function TenantActiveMaintenanceReports(): JSX.Element {
  const { data } = useMaintenanceRequests({ limit: DASHBOARD_MAINTENANCE_LOOKUP });

  const activeReports = (data?.items ?? [])
    .filter((request) => request.status !== MAINTENANCE_STATUS.SOLVED)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, MAX_ACTIVE_MAINTENANCE_SHOWN);

  if (activeReports.length === 0) {
    return (
      <EmptyState
        icon={<Wrench className="size-6" aria-hidden="true" />}
        title="Sin reportes activos"
        description="Cuando reportes un daño, lo verás aquí hasta que quede resuelto."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {activeReports.map((request) => (
        <MaintenanceReportCard key={request.id} request={request} basePath="/tenant" />
      ))}
      <Button asChild variant="link" className="self-start px-0">
        <Link to="/tenant/maintenance">Ver todos mis reportes</Link>
      </Button>
    </div>
  );
}

interface ServiceBillAlertItemProps {
  billId: string;
  tenantId: string;
}

/** Una fila de alerta: resuelve los splits del recibo y muestra la parte del arrendatario si ya existe. */
function ServiceBillAlertItem({ billId, tenantId }: ServiceBillAlertItemProps): JSX.Element | null {
  const { data: bill } = useServiceBill(billId);
  if (!bill) return null;

  const ownSplit = bill.splits.find((split) => split.tenantId === tenantId);
  const isNotified = bill.status === SERVICE_BILL_STATUS.NOTIFIED;

  return (
    <li className="flex items-center justify-between gap-4 py-3 text-sm">
      <div className="flex items-center gap-2">
        <ServiceTypeIcon type={bill.serviceType} className="text-muted-foreground" />
        <div>
          <p className="font-medium">{SERVICE_TYPE_LABELS[bill.serviceType]}</p>
          <p className="text-xs text-muted-foreground">
            {isNotified ? 'Notificado' : 'Pendiente'} · Vence {formatDateShort(bill.dueDate)}
          </p>
        </div>
      </div>
      <span className="font-medium">{formatCurrency(ownSplit?.amount ?? bill.totalAmount)}</span>
    </li>
  );
}

/** Recibos de servicios notificados (o pendientes) del inmueble del arrendatario, con enlace al listado completo. */
function TenantServiceAlerts(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const { data: contractsData } = useContracts({ limit: MAX_CONTRACTS_LOOKUP });
  const contract = contractsData?.items.find((item) => BILLABLE_STATUSES.includes(item.status));

  const { data: billsData } = useServiceBillsByProperty(contract?.propertyId, {
    limit: DASHBOARD_SERVICE_BILLS_LOOKUP,
  });

  const alertBills = (billsData?.items ?? [])
    .filter(
      (bill) =>
        bill.status === SERVICE_BILL_STATUS.NOTIFIED || bill.status === SERVICE_BILL_STATUS.SPLIT,
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, MAX_ALERTS_SHOWN);

  if (!contract || alertBills.length === 0) {
    return (
      <EmptyState
        icon={<Droplets className="size-6" aria-hidden="true" />}
        title="Sin alertas de servicios"
        description="Cuando tu arrendador divida y notifique un recibo, lo verás aquí."
      />
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col divide-y">
        {alertBills.map((bill) => (
          <ServiceBillAlertItem key={bill.id} billId={bill.id} tenantId={user?.id ?? ''} />
        ))}
      </ul>
      <Button asChild variant="link" className="mt-2 self-start px-0">
        <Link to="/tenant/service-bills">Ver mis servicios</Link>
      </Button>
    </div>
  );
}

interface PaymentMonthStatusProps {
  dueDate: string;
  isOverdue: boolean;
}

/** "Al día ✓" / "Pendiente" / "En mora desde hace X días" (sección 8.3). */
function PaymentMonthStatus({ dueDate, isOverdue }: PaymentMonthStatusProps): JSX.Element {
  if (isOverdue) {
    const overdueDays = Math.max(1, -daysUntil(dueDate));
    return (
      <span className="rounded-full bg-destructive/10 px-3 py-1 text-sm font-medium text-destructive">
        En mora desde hace {overdueDays} {overdueDays === 1 ? 'día' : 'días'}
      </span>
    );
  }

  return (
    <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
      Pendiente
    </span>
  );
}

export default TenantDashboardView;
