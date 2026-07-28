import DashboardLayout from '@/components/common/DashboardLayout';
import InventoryDetailView from '@/components/common/inventory/InventoryDetailView';

function InventoryDetailPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <InventoryDetailView basePath="/agency" viewerRole="landlord" />
    </DashboardLayout>
  );
}

export default InventoryDetailPage;
