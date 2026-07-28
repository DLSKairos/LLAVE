import { APP_NAME } from '@llave/shared';
import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import InstallPromptBanner from '@/components/common/InstallPromptBanner';
import NotificationBell from '@/components/common/NotificationBell';
import OfflineBanner from '@/components/common/OfflineBanner';
import PushPermissionBanner from '@/components/common/PushPermissionBanner';
import { Button } from '@/components/ui/Button';
import { getNavItemsForRole } from '@/lib/nav-items';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useLogout } from '@/services/auth.service';

interface DashboardLayoutProps {
  /** Etiqueta del rol mostrada en el sidebar, p.ej. "Panel del arrendador". */
  roleLabel: string;
  children: ReactNode;
}

/** Layout base (sidebar + topbar) compartido por los dashboards de cada rol, con navegación real por rol. */
function DashboardLayout({ roleLabel, children }: DashboardLayoutProps): JSX.Element {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logoutMutation = useLogout();
  const navItems = user ? getNavItemsForRole(user.role) : [];

  const handleLogout = async (): Promise<void> => {
    try {
      await logoutMutation.mutateAsync();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const navLinkClassName = ({ isActive }: { isActive: boolean }): string =>
    cn(
      'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
      isActive
        ? 'bg-primary/10 text-primary'
        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
    );

  const mobileNavLinkClassName = ({ isActive }: { isActive: boolean }): string =>
    cn(
      'flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
      isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground',
    );

  return (
    <div className="flex min-h-screen flex-col">
      <OfflineBanner />
      <div className="flex flex-1">
        <aside className="hidden w-60 shrink-0 flex-col border-r bg-card p-4 sm:flex">
          <span className="text-xl font-bold tracking-tight text-primary">{APP_NAME}</span>
          <span className="mt-1 text-xs text-muted-foreground">{roleLabel}</span>

          <nav className="mt-6 flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClassName}>
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <div className="flex flex-1 flex-col">
          <header className="flex items-center justify-between border-b bg-card px-4 py-3 sm:px-6">
            <div className="flex flex-col sm:hidden">
              <span className="text-lg font-bold tracking-tight text-primary">{APP_NAME}</span>
              <span className="text-xs text-muted-foreground">{roleLabel}</span>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <NotificationBell />
              <span className="hidden text-sm text-muted-foreground sm:inline">
                {user?.name ?? 'Usuario'}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={logoutMutation.isPending}
                onClick={() => void handleLogout()}
              >
                <LogOut className="size-4" />
                {logoutMutation.isPending ? 'Saliendo...' : 'Cerrar sesión'}
              </Button>
            </div>
          </header>

          <nav
            className="flex gap-1 overflow-x-auto border-b bg-card px-4 py-2 sm:hidden"
            aria-label="Navegación principal"
          >
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={mobileNavLinkClassName}>
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>

          <main className="flex-1 p-4 sm:p-6">
            <PushPermissionBanner />
            <InstallPromptBanner />
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export default DashboardLayout;
