import DashboardLayout from '@/components/common/DashboardLayout';
import TenantPayPaymentView from '@/components/tenant/TenantPayPaymentView';

function PaymentPayPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <TenantPayPaymentView />
    </DashboardLayout>
  );
}

export default PaymentPayPage;
