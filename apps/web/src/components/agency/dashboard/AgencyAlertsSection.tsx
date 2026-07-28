import type { AgencyDashboard } from '@llave/shared';
import { AlertTriangle, CalendarClock, Droplets, Wrench } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

interface AlertItem {
  key: string;
  icon: ReactNode;
  label: string;
  count: number;
  to: string;
}

interface AgencyAlertsSectionProps {
  alerts: AgencyDashboard['alerts'] | undefined;
  isLoading: boolean;
  /** `/agency`, único basePath de este dashboard (se mantiene por consistencia con las demás vistas compartidas). */
  basePath: string;
}

/**
 * Alertas críticas del dashboard de inmobiliaria (sección 8.4): cada card es
 * clicable y navega a la lista correspondiente (pagos, contratos,
 * mantenimiento o recibos de servicios).
 */
function AgencyAlertsSection({
  alerts,
  isLoading,
  basePath,
}: AgencyAlertsSectionProps): JSX.Element {
  const navigate = useNavigate();

  const items: AlertItem[] = [
    {
      key: 'overdue-payments',
      icon: <AlertTriangle className="size-5 text-destructive" aria-hidden="true" />,
      label: 'Pagos en mora',
      count: alerts?.overduePayments ?? 0,
      to: `${basePath}/payments`,
    },
    {
      key: 'expiring-contracts',
      icon: <CalendarClock className="size-5 text-amber-600" aria-hidden="true" />,
      label: 'Contratos por vencer',
      count: alerts?.expiringContracts ?? 0,
      to: `${basePath}/contracts`,
    },
    {
      key: 'open-maintenance',
      icon: <Wrench className="size-5 text-amber-600" aria-hidden="true" />,
      label: 'Mantenimientos abiertos',
      count: alerts?.openMaintenance ?? 0,
      to: `${basePath}/maintenance`,
    },
    {
      key: 'pending-bills',
      icon: <Droplets className="size-5 text-amber-600" aria-hidden="true" />,
      label: 'Recibos pendientes',
      count: alerts?.pendingBills ?? 0,
      to: `${basePath}/service-bills`,
    },
  ];

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Alertas críticas</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => navigate(item.to)}
            className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card
              className={cn(
                'h-full transition-shadow hover:shadow-md',
                item.count > 0 && 'border-current/20',
              )}
            >
              <CardContent className="flex items-center gap-3 py-4">
                {item.icon}
                <div>
                  <p className="text-xl font-semibold">{isLoading ? '—' : item.count}</p>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                </div>
              </CardContent>
            </Card>
          </button>
        ))}
      </div>
    </div>
  );
}

export default AgencyAlertsSection;
