import DashboardLayout from '@/components/common/DashboardLayout';
import TenantServiceBillsView from '@/components/tenant/TenantServiceBillsView';

function ServiceBillsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <TenantServiceBillsView />
    </DashboardLayout>
  );
}

export default ServiceBillsPage;
