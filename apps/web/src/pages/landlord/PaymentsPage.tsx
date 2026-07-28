import DashboardLayout from '@/components/common/DashboardLayout';
import PaymentsManagementView from '@/components/common/payment/PaymentsManagementView';

function PaymentsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <PaymentsManagementView basePath="/landlord" allowBulkGenerate={false} />
    </DashboardLayout>
  );
}

export default PaymentsPage;
