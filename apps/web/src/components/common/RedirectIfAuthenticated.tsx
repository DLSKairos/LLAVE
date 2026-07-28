import { Navigate, Outlet } from 'react-router-dom';
import { getDashboardPathForRole } from '@/lib/routes';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Usado en rutas públicas de autenticación (/login, /register): si el
 * usuario ya tiene sesión activa, lo envía directo a su dashboard en vez de
 * mostrarle el formulario de nuevo.
 */
function RedirectIfAuthenticated(): JSX.Element {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  return <Outlet />;
}

export default RedirectIfAuthenticated;
