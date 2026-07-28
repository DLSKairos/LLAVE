import DashboardLayout from '@/components/common/DashboardLayout';
import TenantServiceBillNewView from '@/components/tenant/TenantServiceBillNewView';

function ServiceBillNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <TenantServiceBillNewView />
    </DashboardLayout>
  );
}

export default ServiceBillNewPage;
