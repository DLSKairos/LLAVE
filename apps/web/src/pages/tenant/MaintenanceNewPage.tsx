import DashboardLayout from '@/components/common/DashboardLayout';
import MaintenanceNewView from '@/components/common/maintenance/MaintenanceNewView';

function MaintenanceNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <MaintenanceNewView basePath="/tenant" />
    </DashboardLayout>
  );
}

export default MaintenanceNewPage;
