import DashboardLayout from '@/components/common/DashboardLayout';
import ContractWizard from '@/components/common/contract/ContractWizard';

function ContractNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <ContractWizard basePath="/landlord" />
    </DashboardLayout>
  );
}

export default ContractNewPage;
