import { formatCurrency, type AgencyDashboard } from '@llave/shared';
import { AlertTriangle, Building2, Clock3, FileCheck2, Percent, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

type KpiTone = 'neutral' | 'success' | 'destructive' | 'warning';

const TONE_CLASSES: Record<KpiTone, string> = {
  neutral: 'bg-primary/10 text-primary',
  success: 'bg-emerald-100 text-emerald-700',
  destructive: 'bg-destructive/10 text-destructive',
  warning: 'bg-amber-100 text-amber-700',
};

interface KpiItem {
  key: string;
  icon: ReactNode;
  label: string;
  value: string;
  tone: KpiTone;
}

interface AgencyKpiCardsProps {
  kpis: AgencyDashboard['kpis'] | undefined;
  isLoading: boolean;
}

/** Fila de KPIs del dashboard de inmobiliaria (sección 8.4): inmuebles, ocupación, ingresos, mora y contratos. */
function AgencyKpiCards({ kpis, isLoading }: AgencyKpiCardsProps): JSX.Element {
  const items: KpiItem[] = [
    {
      key: 'total-properties',
      icon: <Building2 className="size-4" aria-hidden="true" />,
      label: 'Total de inmuebles',
      value: String(kpis?.totalProperties ?? 0),
      tone: 'neutral',
    },
    {
      key: 'occupancy',
      icon: <Percent className="size-4" aria-hidden="true" />,
      label: 'Ocupación',
      value: `${kpis?.occupancyRate ?? 0}%`,
      tone: 'neutral',
    },
    {
      key: 'month-income',
      icon: <Wallet className="size-4" aria-hidden="true" />,
      label: 'Ingresos del mes',
      value: formatCurrency(kpis?.monthIncome ?? 0),
      tone: 'success',
    },
    {
      key: 'month-overdue',
      icon: <AlertTriangle className="size-4" aria-hidden="true" />,
      label: 'Mora actual',
      value: formatCurrency(kpis?.monthOverdue ?? 0),
      tone: 'destructive',
    },
    {
      key: 'active-contracts',
      icon: <FileCheck2 className="size-4" aria-hidden="true" />,
      label: 'Contratos activos',
      value: String(kpis?.activeContracts ?? 0),
      tone: 'neutral',
    },
    {
      key: 'expiring-contracts',
      icon: <Clock3 className="size-4" aria-hidden="true" />,
      label: 'Por vencer',
      value: String(kpis?.expiringContracts ?? 0),
      tone: 'warning',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {items.map((item) => (
        <Card key={item.key}>
          <CardContent className="flex items-center gap-3 py-5">
            <div
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-full',
                TONE_CLASSES[item.tone],
              )}
            >
              {item.icon}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">{item.label}</p>
              <p className="truncate text-lg font-semibold">{isLoading ? '—' : item.value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default AgencyKpiCards;
