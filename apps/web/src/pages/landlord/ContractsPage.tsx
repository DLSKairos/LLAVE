import DashboardLayout from '@/components/common/DashboardLayout';
import ContractsListView from '@/components/common/contract/ContractsListView';

function ContractsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <ContractsListView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default ContractsPage;
