import DashboardLayout from '@/components/common/DashboardLayout';
import PropertyWizard from '@/components/common/property/PropertyWizard';

function PropertyNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <PropertyWizard basePath="/landlord" />
    </DashboardLayout>
  );
}

export default PropertyNewPage;
