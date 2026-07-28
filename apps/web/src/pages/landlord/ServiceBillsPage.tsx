import DashboardLayout from '@/components/common/DashboardLayout';
import ServiceBillListView from '@/components/common/service-bill/ServiceBillListView';

function ServiceBillsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <ServiceBillListView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default ServiceBillsPage;
