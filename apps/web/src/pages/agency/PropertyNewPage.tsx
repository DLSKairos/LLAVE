import DashboardLayout from '@/components/common/DashboardLayout';
import PropertyWizard from '@/components/common/property/PropertyWizard';

function PropertyNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <PropertyWizard basePath="/agency" />
    </DashboardLayout>
  );
}

export default PropertyNewPage;
