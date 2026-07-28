import DashboardLayout from '@/components/common/DashboardLayout';
import MaintenanceDetailView from '@/components/common/maintenance/MaintenanceDetailView';

function MaintenanceDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <MaintenanceDetailView basePath="/tenant" />
    </DashboardLayout>
  );
}

export default MaintenanceDetailPage;
