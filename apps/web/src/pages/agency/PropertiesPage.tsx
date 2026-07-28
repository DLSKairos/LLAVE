import { USER_ROLE } from '@llave/shared';
import DashboardLayout from '@/components/common/DashboardLayout';
import PropertiesListView from '@/components/common/property/PropertiesListView';
import { useAgents } from '@/services/agency.service';
import { useAuthStore } from '@/stores/auth.store';

function PropertiesPage(): JSX.Element {
  const isAgencyAdmin = useAuthStore((state) => state.user?.role === USER_ROLE.AGENCY_ADMIN);
  // El filtro por agente (sección 8.4) solo aplica para AGENCY_ADMIN: un AGENT ya ve
  // únicamente sus propios inmuebles asignados, así que el filtro no le aporta nada.
  const { data: agents } = useAgents();

  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <PropertiesListView basePath="/agency" agents={isAgencyAdmin ? agents : undefined} />
    </DashboardLayout>
  );
}

export default PropertiesPage;
