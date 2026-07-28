import DashboardLayout from '@/components/common/DashboardLayout';
import MaintenanceNewView from '@/components/common/maintenance/MaintenanceNewView';

function MaintenanceNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <MaintenanceNewView basePath="/agency" />
    </DashboardLayout>
  );
}

export default MaintenanceNewPage;
