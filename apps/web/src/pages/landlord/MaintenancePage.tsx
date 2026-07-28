import DashboardLayout from '@/components/common/DashboardLayout';
import MaintenanceListView from '@/components/common/maintenance/MaintenanceListView';

function MaintenancePage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <MaintenanceListView basePath="/landlord" showPropertyFilter />
    </DashboardLayout>
  );
}

export default MaintenancePage;
