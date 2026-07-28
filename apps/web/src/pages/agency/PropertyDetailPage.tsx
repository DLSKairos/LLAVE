import DashboardLayout from '@/components/common/DashboardLayout';
import PropertyDetailView from '@/components/common/property/PropertyDetailView';

function PropertyDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <PropertyDetailView basePath="/agency" />
    </DashboardLayout>
  );
}

export default PropertyDetailPage;
