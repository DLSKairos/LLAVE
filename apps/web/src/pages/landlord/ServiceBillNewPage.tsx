import DashboardLayout from '@/components/common/DashboardLayout';
import ServiceBillNewView from '@/components/common/service-bill/ServiceBillNewView';

function ServiceBillNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <ServiceBillNewView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default ServiceBillNewPage;
