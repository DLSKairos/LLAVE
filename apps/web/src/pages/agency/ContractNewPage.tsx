import DashboardLayout from '@/components/common/DashboardLayout';
import ContractWizard from '@/components/common/contract/ContractWizard';

function ContractNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <ContractWizard basePath="/agency" />
    </DashboardLayout>
  );
}

export default ContractNewPage;
