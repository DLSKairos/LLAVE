import DashboardLayout from '@/components/common/DashboardLayout';
import PropertiesListView from '@/components/common/property/PropertiesListView';

function PropertiesPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <PropertiesListView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default PropertiesPage;
