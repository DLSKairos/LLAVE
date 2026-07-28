import DashboardLayout from '@/components/common/DashboardLayout';
import MaintenanceListView from '@/components/common/maintenance/MaintenanceListView';

function MaintenancePage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <MaintenanceListView basePath="/agency" showPropertyFilter />
    </DashboardLayout>
  );
}

export default MaintenancePage;
