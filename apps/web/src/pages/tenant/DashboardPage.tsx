import DashboardLayout from '@/components/common/DashboardLayout';
import TenantDashboardView from '@/components/tenant/TenantDashboardView';

function DashboardPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <TenantDashboardView />
    </DashboardLayout>
  );
}

export default DashboardPage;
