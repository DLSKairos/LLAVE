import DashboardLayout from '@/components/common/DashboardLayout';
import NotificationsView from '@/components/common/notification/NotificationsView';

function NotificationsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <NotificationsView />
    </DashboardLayout>
  );
}

export default NotificationsPage;
