import DashboardLayout from '@/components/common/DashboardLayout';
import InventoryDetailView from '@/components/common/inventory/InventoryDetailView';

function InventoryDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <InventoryDetailView basePath="/landlord" viewerRole="landlord" />
    </DashboardLayout>
  );
}

export default InventoryDetailPage;
