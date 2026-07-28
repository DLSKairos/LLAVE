import DashboardLayout from '@/components/common/DashboardLayout';
import InventoryDetailView from '@/components/common/inventory/InventoryDetailView';

function InventoryDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <InventoryDetailView basePath="/tenant" viewerRole="tenant" />
    </DashboardLayout>
  );
}

export default InventoryDetailPage;
