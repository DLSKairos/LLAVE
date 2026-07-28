import {
  CONTRACT_STATUS,
  formatCurrency,
  formatDateShort,
  formatPeriod,
  SERVICE_TYPE_LABELS,
  type ContractStatus,
  type ServiceBill,
} from '@llave/shared';
import { Droplets, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import QueryErrorState from '@/components/common/QueryErrorState';
import ServiceBillStatusBadge from '@/components/common/service-bill/ServiceBillStatusBadge';
import ServiceTypeIcon from '@/components/common/service-bill/ServiceTypeIcon';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { useContracts } from '@/services/contract.service';
import { useServiceBill, useServiceBillsByProperty } from '@/services/service-bill.service';
import { useAuthStore } from '@/stores/auth.store';

const MAX_CONTRACTS_LOOKUP = 50;
const MAX_BILLS_LOOKUP = 50;
const BILLABLE_STATUSES: readonly ContractStatus[] = [
  CONTRACT_STATUS.ACTIVE,
  CONTRACT_STATUS.EXPIRING_SOON,
];

interface ServiceBillTenantCardProps {
  bill: ServiceBill;
  tenantId: string;
}

/** Tarjeta de un recibo desde la perspectiva del arrendatario: su parte en grande, el total como referencia. */
function ServiceBillTenantCard({ bill, tenantId }: ServiceBillTenantCardProps): JSX.Element {
  const { data: billWithSplits } = useServiceBill(bill.id);
  const ownSplit = billWithSplits?.splits.find((split) => split.tenantId === tenantId);

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-medium">
            <ServiceTypeIcon type={bill.serviceType} />
            {SERVICE_TYPE_LABELS[bill.serviceType]}
          </p>
          <ServiceBillStatusBadge status={bill.status} />
        </div>

        <p className="text-xs capitalize text-muted-foreground">
          Período {formatPeriod(bill.billingPeriod)} · Vence {formatDateShort(bill.dueDate)}
        </p>

        {ownSplit ? (
          <div>
            <p className="text-xs text-muted-foreground">
              Tu parte ({ownSplit.persons} persona(s))
            </p>
            <p className="text-2xl font-semibold">{formatCurrency(ownSplit.amount)}</p>
            <p className="text-xs text-muted-foreground">
              Total del recibo: {formatCurrency(bill.totalAmount)}
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Total del recibo:{' '}
            <span className="font-medium text-foreground">{formatCurrency(bill.totalAmount)}</span>{' '}
            · aún no se ha dividido entre las unidades.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * `/tenant/service-bills` (sección 8.3, Bloque 9): recibos de servicios del
 * inmueble del contrato activo del arrendatario, destacando su parte cuando
 * ya existe una división que lo incluye.
 */
function TenantServiceBillsView(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const { data: contractsData, isLoading: isLoadingContracts } = useContracts({
    limit: MAX_CONTRACTS_LOOKUP,
  });
  const contract = contractsData?.items.find((item) => BILLABLE_STATUSES.includes(item.status));

  const {
    data: billsData,
    isLoading: isLoadingBills,
    isError,
    refetch,
  } = useServiceBillsByProperty(contract?.propertyId, { limit: MAX_BILLS_LOOKUP });

  const isLoading = isLoadingContracts || (Boolean(contract) && isLoadingBills);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Mis servicios</h1>
          <p className="text-sm text-muted-foreground">
            Recibos de servicios públicos de tu inmueble y la parte que te corresponde pagar.
          </p>
        </div>
        {contract && (
          <Button asChild>
            <Link to="/tenant/service-bills/new">
              <Plus className="size-4" aria-hidden="true" />
              Subir recibo
            </Link>
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div
            role="status"
            aria-label="Cargando recibos de servicios"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </div>
      ) : !contract ? (
        <EmptyState
          icon={<Droplets className="size-6" aria-hidden="true" />}
          title="No tienes un contrato activo"
          description="Cuando tengas un contrato activo, aquí verás los recibos de servicios de tu inmueble."
        />
      ) : isError ? (
        <QueryErrorState
          message="No pudimos cargar los recibos de servicios de tu inmueble."
          onRetry={() => void refetch()}
        />
      ) : !billsData || billsData.items.length === 0 ? (
        <EmptyState
          icon={<Droplets className="size-6" aria-hidden="true" />}
          title="Aún no hay recibos de servicios"
          description="Cuando tu arrendador suba un recibo, o subas uno tú, lo verás aquí."
          action={
            <Button asChild>
              <Link to="/tenant/service-bills/new">
                <Plus className="size-4" aria-hidden="true" />
                Subir recibo
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {billsData.items.map((bill) => (
            <ServiceBillTenantCard key={bill.id} bill={bill} tenantId={user?.id ?? ''} />
          ))}
        </div>
      )}
    </div>
  );
}

export default TenantServiceBillsView;
