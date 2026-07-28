import DashboardLayout from '@/components/common/DashboardLayout';
import ServiceBillDetailView from '@/components/common/service-bill/ServiceBillDetailView';

function ServiceBillDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <ServiceBillDetailView basePath="/agency" />
    </DashboardLayout>
  );
}

export default ServiceBillDetailPage;
