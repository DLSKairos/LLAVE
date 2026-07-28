import DashboardLayout from '@/components/common/DashboardLayout';
import InventoryResolveDeliveryView from '@/components/common/inventory/InventoryResolveDeliveryView';

function InventoryNewPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <InventoryResolveDeliveryView basePath="/agency" />
    </DashboardLayout>
  );
}

export default InventoryNewPage;
