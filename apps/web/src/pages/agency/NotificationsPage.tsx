import DashboardLayout from '@/components/common/DashboardLayout';
import NotificationsView from '@/components/common/notification/NotificationsView';

function NotificationsPage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <NotificationsView />
    </DashboardLayout>
  );
}

export default NotificationsPage;
