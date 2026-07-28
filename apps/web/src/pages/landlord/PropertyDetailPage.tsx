import DashboardLayout from '@/components/common/DashboardLayout';
import PropertyDetailView from '@/components/common/property/PropertyDetailView';

function PropertyDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <PropertyDetailView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default PropertyDetailPage;
