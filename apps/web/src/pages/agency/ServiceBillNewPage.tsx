import DashboardLayout from '@/components/common/DashboardLayout';
import ServiceBillNewView from '@/components/common/service-bill/ServiceBillNewView';

function ServiceBillNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <ServiceBillNewView basePath="/agency" />
    </DashboardLayout>
  );
}

export default ServiceBillNewPage;
