import DashboardLayout from '@/components/common/DashboardLayout';
import ContractDetailView from '@/components/common/contract/ContractDetailView';

function ContractDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <ContractDetailView basePath="/agency" />
    </DashboardLayout>
  );
}

export default ContractDetailPage;
