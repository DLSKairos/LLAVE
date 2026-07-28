import DashboardLayout from '@/components/common/DashboardLayout';
import InventoryResolveDeliveryView from '@/components/common/inventory/InventoryResolveDeliveryView';

function InventoryNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <InventoryResolveDeliveryView basePath="/landlord" />
    </DashboardLayout>
  );
}

export default InventoryNewPage;
