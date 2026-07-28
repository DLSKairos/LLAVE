import { USER_ROLE } from '@llave/shared';
import { ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import AgentsReportCard from '@/components/agency/reports/AgentsReportCard';
import DelinquencyReportCard from '@/components/agency/reports/DelinquencyReportCard';
import IncomeReportCard from '@/components/agency/reports/IncomeReportCard';
import OccupancyReportCard from '@/components/agency/reports/OccupancyReportCard';
import DashboardLayout from '@/components/common/DashboardLayout';
import EmptyState from '@/components/common/EmptyState';
import {
  useAgencyAgentsReport,
  useAgencyDelinquencyReport,
  useAgencyIncomeReport,
  useAgencyOccupancyReport,
} from '@/services/agency.service';
import { useAuthStore } from '@/stores/auth.store';

/** Rango por defecto del reporte de ingresos: últimos 6 meses (mes actual incluido). */
const MONTHS_BACK_DEFAULT = 5;

function currentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftPeriod(period: string, months: number): string {
  const [year, month] = period.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * `/agency/reports` (sección 8.4, Bloque 13): reportes consolidados de
 * ingresos, ocupación, mora y agentes. Exclusivo del AGENCY_ADMIN — no está
 * en la navegación del AGENT (`lib/nav-items.tsx`), pero si un AGENT llega
 * aquí por URL directa (la ruta permite ambos roles, igual que el
 * dashboard) ve un mensaje de acceso restringido en vez de un error o una
 * redirección silenciosa.
 */
function ReportsPage(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const isAgencyAdmin = user?.role === USER_ROLE.AGENCY_ADMIN;

  return (
    <DashboardLayout roleLabel={isAgencyAdmin ? 'Panel de la inmobiliaria' : 'Panel del agente'}>
      {isAgencyAdmin ? (
        <ReportsContent />
      ) : (
        <div className="mx-auto max-w-md py-16">
          <EmptyState
            icon={<ShieldAlert className="size-6" aria-hidden="true" />}
            title="Acceso restringido"
            description="Los reportes consolidados de la inmobiliaria solo están disponibles para el administrador de la agencia."
          />
        </div>
      )}
    </DashboardLayout>
  );
}

function ReportsContent(): JSX.Element {
  const [to, setTo] = useState(currentPeriod());
  const [from, setFrom] = useState(() => shiftPeriod(currentPeriod(), -MONTHS_BACK_DEFAULT));

  const incomeQuery = useAgencyIncomeReport({ from, to });
  const occupancyQuery = useAgencyOccupancyReport();
  const delinquencyQuery = useAgencyDelinquencyReport();
  const agentsQuery = useAgencyAgentsReport();

  const handleFromChange = (value: string): void => {
    setFrom(value > to ? to : value);
  };

  const handleToChange = (value: string): void => {
    setTo(value < from ? from : value);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Reportes</h1>
        <p className="text-sm text-muted-foreground">
          Ingresos, ocupación, mora y rendimiento de agentes de tu inmobiliaria.
        </p>
      </div>

      <IncomeReportCard
        report={incomeQuery.data}
        isLoading={incomeQuery.isLoading}
        isError={incomeQuery.isError}
        onRetry={() => void incomeQuery.refetch()}
        from={from}
        to={to}
        onFromChange={handleFromChange}
        onToChange={handleToChange}
      />

      <OccupancyReportCard
        report={occupancyQuery.data}
        isLoading={occupancyQuery.isLoading}
        isError={occupancyQuery.isError}
        onRetry={() => void occupancyQuery.refetch()}
      />

      <DelinquencyReportCard
        items={delinquencyQuery.data}
        isLoading={delinquencyQuery.isLoading}
        isError={delinquencyQuery.isError}
        onRetry={() => void delinquencyQuery.refetch()}
      />

      <AgentsReportCard
        agents={agentsQuery.data}
        isLoading={agentsQuery.isLoading}
        isError={agentsQuery.isError}
        onRetry={() => void agentsQuery.refetch()}
      />
    </div>
  );
}

export default ReportsPage;
