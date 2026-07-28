import { USER_ROLE, type UserRole } from '@llave/shared';

/** Ruta del dashboard principal de cada rol, usada por PrivateRoute y tras login/registro. */
export const ROLE_DASHBOARD_PATH: Record<UserRole, string> = {
  [USER_ROLE.LANDLORD]: '/landlord/dashboard',
  [USER_ROLE.TENANT]: '/tenant/dashboard',
  [USER_ROLE.AGENCY_ADMIN]: '/agency/dashboard',
  [USER_ROLE.AGENT]: '/agency/dashboard',
  [USER_ROLE.PROPERTY_OWNER]: '/landlord/dashboard',
};

export function getDashboardPathForRole(role: UserRole): string {
  return ROLE_DASHBOARD_PATH[role] ?? '/login';
}

/** Ruta del centro de notificaciones de cada rol (Bloque 8, sección 8.2/8.3/8.4). */
export const ROLE_NOTIFICATIONS_PATH: Record<UserRole, string> = {
  [USER_ROLE.LANDLORD]: '/landlord/notifications',
  [USER_ROLE.TENANT]: '/tenant/notifications',
  [USER_ROLE.AGENCY_ADMIN]: '/agency/notifications',
  [USER_ROLE.AGENT]: '/agency/notifications',
  [USER_ROLE.PROPERTY_OWNER]: '/landlord/notifications',
};

export function getNotificationsPathForRole(role: UserRole): string {
  return ROLE_NOTIFICATIONS_PATH[role] ?? '/login';
}

/** Prefijo de rutas (`/landlord`, `/tenant`, `/agency`) usado por las vistas compartidas por rol. */
export const ROLE_BASE_PATH: Record<UserRole, string> = {
  [USER_ROLE.LANDLORD]: '/landlord',
  [USER_ROLE.TENANT]: '/tenant',
  [USER_ROLE.AGENCY_ADMIN]: '/agency',
  [USER_ROLE.AGENT]: '/agency',
  [USER_ROLE.PROPERTY_OWNER]: '/landlord',
};

export function getBasePathForRole(role: UserRole): string {
  return ROLE_BASE_PATH[role] ?? '/login';
}
