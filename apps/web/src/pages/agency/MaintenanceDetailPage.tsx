import DashboardLayout from '@/components/common/DashboardLayout';
import MaintenanceDetailView from '@/components/common/maintenance/MaintenanceDetailView';

function MaintenanceDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <MaintenanceDetailView basePath="/agency" />
    </DashboardLayout>
  );
}

export default MaintenanceDetailPage;
