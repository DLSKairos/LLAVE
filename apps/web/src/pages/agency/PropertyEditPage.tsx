import DashboardLayout from '@/components/common/DashboardLayout';
import PropertyEditView from '@/components/common/property/PropertyEditView';

function PropertyEditPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <PropertyEditView basePath="/agency" />
    </DashboardLayout>
  );
}

export default PropertyEditPage;
