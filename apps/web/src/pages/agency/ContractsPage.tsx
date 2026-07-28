import DashboardLayout from '@/components/common/DashboardLayout';
import ContractsListView from '@/components/common/contract/ContractsListView';

function ContractsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <ContractsListView basePath="/agency" />
    </DashboardLayout>
  );
}

export default ContractsPage;
