import { USER_ROLE } from '@llave/shared';
import AgencyForm from '@/components/agency/AgencyForm';
import AgencyAgentsSection from '@/components/agency/dashboard/AgencyAgentsSection';
import AgencyAlertsSection from '@/components/agency/dashboard/AgencyAlertsSection';
import AgencyKpiCards from '@/components/agency/dashboard/AgencyKpiCards';
import AgencyPropertiesSnapshotTable from '@/components/agency/dashboard/AgencyPropertiesSnapshotTable';
import DashboardLayout from '@/components/common/DashboardLayout';
import { useAgencyDashboard } from '@/services/agency.service';
import { useAuthStore } from '@/stores/auth.store';

const AGENCY_BASE_PATH = '/agency';

function DashboardPage(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const isAgencyAdmin = user?.role === USER_ROLE.AGENCY_ADMIN;
  const hasAgency = Boolean(user?.agencyId);

  return (
    <DashboardLayout roleLabel={isAgencyAdmin ? 'Panel de la inmobiliaria' : 'Panel del agente'}>
      {isAgencyAdmin && !hasAgency ? (
        <div className="mx-auto max-w-2xl">
          <AgencyForm mode="create" />
        </div>
      ) : (
        <DashboardContent isAgencyAdmin={isAgencyAdmin} />
      )}
    </DashboardLayout>
  );
}

interface DashboardContentProps {
  isAgencyAdmin: boolean;
}

/**
 * Dashboard consolidado de la agencia (sección 8.4). El AGENCY_ADMIN ve toda
 * la agencia; el AGENT recibe exactamente el mismo layout con el scope
 * reducido a sus inmuebles asignados que ya viene resuelto desde el backend
 * (`AgencyService.getDashboard`) — no hay lógica adicional de "vista de
 * agente" aquí más allá de textos y títulos.
 */
function DashboardContent({ isAgencyAdmin }: DashboardContentProps): JSX.Element {
  const { data: dashboard, isLoading, isError } = useAgencyDashboard();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">
          {isAgencyAdmin ? 'Panel de la inmobiliaria' : 'Panel del agente'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAgencyAdmin
            ? 'Resumen general de tu inmobiliaria: ocupación, ingresos, mora y alertas activas.'
            : 'Resumen de los inmuebles que tienes a cargo.'}
        </p>
      </div>

      {isError ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          No pudimos cargar el dashboard. Intenta de nuevo.
        </p>
      ) : (
        <>
          <AgencyKpiCards kpis={dashboard?.kpis} isLoading={isLoading} />

          <AgencyAlertsSection
            alerts={dashboard?.alerts}
            isLoading={isLoading}
            basePath={AGENCY_BASE_PATH}
          />

          <AgencyPropertiesSnapshotTable
            properties={dashboard?.propertiesSnapshot}
            isLoading={isLoading}
            basePath={AGENCY_BASE_PATH}
          />

          <AgencyAgentsSection
            agents={dashboard?.agents}
            isLoading={isLoading}
            isAgencyAdmin={isAgencyAdmin}
          />
        </>
      )}
    </div>
  );
}

export default DashboardPage;
