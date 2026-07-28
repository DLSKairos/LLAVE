import { USER_ROLE } from '@llave/shared';
import DashboardLayout from '@/components/common/DashboardLayout';
import PaymentsManagementView from '@/components/common/payment/PaymentsManagementView';
import { useAuthStore } from '@/stores/auth.store';

function PaymentsPage(): JSX.Element {
  const isAgencyAdmin = useAuthStore((state) => state.user?.role === USER_ROLE.AGENCY_ADMIN);

  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <PaymentsManagementView basePath="/agency" allowBulkGenerate={isAgencyAdmin} />
    </DashboardLayout>
  );
}

export default PaymentsPage;
