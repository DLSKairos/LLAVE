import DashboardLayout from '@/components/common/DashboardLayout';
import TenantPaymentsView from '@/components/tenant/TenantPaymentsView';

function PaymentsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <TenantPaymentsView />
    </DashboardLayout>
  );
}

export default PaymentsPage;
