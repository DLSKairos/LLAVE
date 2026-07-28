import DashboardLayout from '@/components/common/DashboardLayout';
import ServiceBillDetailView from '@/components/common/service-bill/ServiceBillDetailView';

function ServiceBillDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <ServiceBillDetailView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default ServiceBillDetailPage;
