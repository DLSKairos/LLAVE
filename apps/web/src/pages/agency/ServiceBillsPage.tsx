import DashboardLayout from '@/components/common/DashboardLayout';
import ServiceBillListView from '@/components/common/service-bill/ServiceBillListView';

function ServiceBillsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <ServiceBillListView basePath="/agency" />
    </DashboardLayout>
  );
}

export default ServiceBillsPage;
