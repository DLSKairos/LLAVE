import type { UserRole } from '@llave/shared';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getDashboardPathForRole } from '@/lib/routes';
import { useAuthStore } from '@/stores/auth.store';

interface PrivateRouteProps {
  /** Si se define, solo estos roles pueden acceder; los demás son redirigidos a su propio dashboard. */
  allowedRoles?: UserRole[];
}

/**
 * Guarda de rutas privadas (sección 3, "PrivateRoute por rol"). El rol
 * siempre se valida también en el backend (regla 12 de la sección 11); esto
 * solo oculta la UI a la que el usuario no tiene acceso.
 */
function PrivateRoute({ allowedRoles }: PrivateRouteProps): JSX.Element {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  return <Outlet />;
}

export default PrivateRoute;
