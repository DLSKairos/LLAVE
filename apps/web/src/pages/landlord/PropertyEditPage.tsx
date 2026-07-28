import DashboardLayout from '@/components/common/DashboardLayout';
import PropertyEditView from '@/components/common/property/PropertyEditView';

function PropertyEditPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <PropertyEditView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default PropertyEditPage;
