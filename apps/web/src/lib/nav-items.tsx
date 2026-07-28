import { USER_ROLE, type UserRole } from '@llave/shared';
import {
  Bell,
  BarChart3,
  Building2,
  CreditCard,
  Droplets,
  FileText,
  Home,
  Settings,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import type { ReactNode } from 'react';

export interface DashboardNavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

const LANDLORD_NAV_ITEMS: DashboardNavItem[] = [
  { to: '/landlord/dashboard', label: 'Inicio', icon: <Home className="size-4" /> },
  { to: '/landlord/properties', label: 'Inmuebles', icon: <Building2 className="size-4" /> },
  { to: '/landlord/contracts', label: 'Contratos', icon: <FileText className="size-4" /> },
  { to: '/landlord/payments', label: 'Pagos', icon: <CreditCard className="size-4" /> },
  { to: '/landlord/service-bills', label: 'Servicios', icon: <Droplets className="size-4" /> },
  { to: '/landlord/maintenance', label: 'Mantenimiento', icon: <Wrench className="size-4" /> },
  { to: '/landlord/notifications', label: 'Notificaciones', icon: <Bell className="size-4" /> },
  { to: '/landlord/profile', label: 'Perfil', icon: <User className="size-4" /> },
];

const TENANT_NAV_ITEMS: DashboardNavItem[] = [
  { to: '/tenant/dashboard', label: 'Inicio', icon: <Home className="size-4" /> },
  { to: '/tenant/contract', label: 'Mi contrato', icon: <FileText className="size-4" /> },
  { to: '/tenant/payments', label: 'Pagos', icon: <CreditCard className="size-4" /> },
  { to: '/tenant/service-bills', label: 'Servicios', icon: <Droplets className="size-4" /> },
  { to: '/tenant/maintenance', label: 'Mantenimiento', icon: <Wrench className="size-4" /> },
  { to: '/tenant/notifications', label: 'Notificaciones', icon: <Bell className="size-4" /> },
  { to: '/tenant/profile', label: 'Perfil', icon: <User className="size-4" /> },
];

const AGENCY_ADMIN_NAV_ITEMS: DashboardNavItem[] = [
  { to: '/agency/dashboard', label: 'Inicio', icon: <Home className="size-4" /> },
  { to: '/agency/properties', label: 'Inmuebles', icon: <Building2 className="size-4" /> },
  { to: '/agency/contracts', label: 'Contratos', icon: <FileText className="size-4" /> },
  { to: '/agency/payments', label: 'Pagos', icon: <CreditCard className="size-4" /> },
  { to: '/agency/service-bills', label: 'Servicios', icon: <Droplets className="size-4" /> },
  { to: '/agency/maintenance', label: 'Mantenimiento', icon: <Wrench className="size-4" /> },
  { to: '/agency/agents', label: 'Agentes', icon: <Users className="size-4" /> },
  // Reportes consolidados (sección 8.4, Bloque 13) — exclusivo de AGENCY_ADMIN, por eso no está en AGENT_NAV_ITEMS.
  { to: '/agency/reports', label: 'Reportes', icon: <BarChart3 className="size-4" /> },
  { to: '/agency/notifications', label: 'Notificaciones', icon: <Bell className="size-4" /> },
  { to: '/agency/settings', label: 'Configuración', icon: <Settings className="size-4" /> },
];

const AGENT_NAV_ITEMS: DashboardNavItem[] = [
  { to: '/agency/dashboard', label: 'Inicio', icon: <Home className="size-4" /> },
  { to: '/agency/properties', label: 'Inmuebles', icon: <Building2 className="size-4" /> },
  { to: '/agency/contracts', label: 'Contratos', icon: <FileText className="size-4" /> },
  { to: '/agency/payments', label: 'Pagos', icon: <CreditCard className="size-4" /> },
  { to: '/agency/service-bills', label: 'Servicios', icon: <Droplets className="size-4" /> },
  { to: '/agency/maintenance', label: 'Mantenimiento', icon: <Wrench className="size-4" /> },
  { to: '/agency/notifications', label: 'Notificaciones', icon: <Bell className="size-4" /> },
  { to: '/agency/settings', label: 'Perfil', icon: <User className="size-4" /> },
];

/** Ítems de navegación del sidebar/topbar del dashboard según el rol del usuario. */
export function getNavItemsForRole(role: UserRole): DashboardNavItem[] {
  switch (role) {
    case USER_ROLE.LANDLORD:
    case USER_ROLE.PROPERTY_OWNER:
      return LANDLORD_NAV_ITEMS;
    case USER_ROLE.TENANT:
      return TENANT_NAV_ITEMS;
    case USER_ROLE.AGENCY_ADMIN:
      return AGENCY_ADMIN_NAV_ITEMS;
    case USER_ROLE.AGENT:
      return AGENT_NAV_ITEMS;
    default:
      return [];
  }
}
