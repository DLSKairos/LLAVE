import DashboardLayout from '@/components/common/DashboardLayout';
import TenantProfileDetailView from '@/components/common/review/TenantProfileDetailView';

function TenantDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <TenantProfileDetailView basePath="/agency" />
    </DashboardLayout>
  );
}

export default TenantDetailPage;
