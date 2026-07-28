import DashboardLayout from '@/components/common/DashboardLayout';
import TenantContractView from '@/components/tenant/TenantContractView';

function ContractPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <TenantContractView />
    </DashboardLayout>
  );
}

export default ContractPage;
