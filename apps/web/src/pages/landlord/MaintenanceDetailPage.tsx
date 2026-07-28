import DashboardLayout from '@/components/common/DashboardLayout';
import MaintenanceDetailView from '@/components/common/maintenance/MaintenanceDetailView';

function MaintenanceDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <MaintenanceDetailView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default MaintenanceDetailPage;
