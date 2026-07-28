import DashboardLayout from '@/components/common/DashboardLayout';
import MaintenanceListView from '@/components/common/maintenance/MaintenanceListView';

function MaintenancePage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <MaintenanceListView basePath="/tenant" />
    </DashboardLayout>
  );
}

export default MaintenancePage;
