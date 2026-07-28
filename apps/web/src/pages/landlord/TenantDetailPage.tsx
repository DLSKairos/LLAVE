import DashboardLayout from '@/components/common/DashboardLayout';
import TenantProfileDetailView from '@/components/common/review/TenantProfileDetailView';

function TenantDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <TenantProfileDetailView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default TenantDetailPage;
