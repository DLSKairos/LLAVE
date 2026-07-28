import { USER_ROLE } from '@llave/shared';
import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import PrivateRoute from '@/components/common/PrivateRoute';
import RedirectIfAuthenticated from '@/components/common/RedirectIfAuthenticated';
import HomePage from '@/pages/HomePage';
import NotFoundPage from '@/pages/NotFoundPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import InvitePage from '@/pages/auth/InvitePage';
import LoginPage from '@/pages/auth/LoginPage';
import MagicLinkPage from '@/pages/auth/MagicLinkPage';
import MagicLinkVerifyPage from '@/pages/auth/MagicLinkVerifyPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';

/**
 * Code-splitting por rutas (Bloque 14, punto 1): las pantallas de
 * autenticación de arriba se cargan de forma eager porque son la puerta de
 * entrada de todos los roles (login siempre se visita primero). Todas las
 * pantallas de `/landlord`, `/tenant` y `/agency` se cargan con
 * `React.lazy` — cada una queda en su propio chunk (o comparte uno con
 * componentes que solo ella usa, como `recharts` en `AgencyReportsPage` o
 * `signature_pad` en las páginas de contrato/inventario) y solo se descarga
 * cuando el usuario navega a esa ruta. El `Suspense` que envuelve
 * `<RouterProvider>` está en `App.tsx`.
 */
const AgencyAgentsPage = lazy(() => import('@/pages/agency/AgentsPage'));
const AgencyContractDetailPage = lazy(() => import('@/pages/agency/ContractDetailPage'));
const AgencyContractNewPage = lazy(() => import('@/pages/agency/ContractNewPage'));
const AgencyContractsPage = lazy(() => import('@/pages/agency/ContractsPage'));
const AgencyDashboardPage = lazy(() => import('@/pages/agency/DashboardPage'));
const AgencyInventoryDetailPage = lazy(() => import('@/pages/agency/InventoryDetailPage'));
const AgencyInventoryNewPage = lazy(() => import('@/pages/agency/InventoryNewPage'));
const AgencyMaintenanceDetailPage = lazy(() => import('@/pages/agency/MaintenanceDetailPage'));
const AgencyMaintenanceNewPage = lazy(() => import('@/pages/agency/MaintenanceNewPage'));
const AgencyMaintenancePage = lazy(() => import('@/pages/agency/MaintenancePage'));
const AgencyNotificationsPage = lazy(() => import('@/pages/agency/NotificationsPage'));
const AgencyPaymentsPage = lazy(() => import('@/pages/agency/PaymentsPage'));
const AgencyPropertiesPage = lazy(() => import('@/pages/agency/PropertiesPage'));
const AgencyPropertyDetailPage = lazy(() => import('@/pages/agency/PropertyDetailPage'));
const AgencyPropertyEditPage = lazy(() => import('@/pages/agency/PropertyEditPage'));
const AgencyPropertyNewPage = lazy(() => import('@/pages/agency/PropertyNewPage'));
const AgencyReportsPage = lazy(() => import('@/pages/agency/ReportsPage'));
const AgencyServiceBillDetailPage = lazy(() => import('@/pages/agency/ServiceBillDetailPage'));
const AgencyServiceBillNewPage = lazy(() => import('@/pages/agency/ServiceBillNewPage'));
const AgencyServiceBillsPage = lazy(() => import('@/pages/agency/ServiceBillsPage'));
const AgencySettingsPage = lazy(() => import('@/pages/agency/SettingsPage'));
const AgencyTenantDetailPage = lazy(() => import('@/pages/agency/TenantDetailPage'));

const LandlordContractDetailPage = lazy(() => import('@/pages/landlord/ContractDetailPage'));
const LandlordContractNewPage = lazy(() => import('@/pages/landlord/ContractNewPage'));
const LandlordContractsPage = lazy(() => import('@/pages/landlord/ContractsPage'));
const LandlordDashboardPage = lazy(() => import('@/pages/landlord/DashboardPage'));
const LandlordInventoryDetailPage = lazy(() => import('@/pages/landlord/InventoryDetailPage'));
const LandlordInventoryNewPage = lazy(() => import('@/pages/landlord/InventoryNewPage'));
const LandlordMaintenanceDetailPage = lazy(() => import('@/pages/landlord/MaintenanceDetailPage'));
const LandlordMaintenanceNewPage = lazy(() => import('@/pages/landlord/MaintenanceNewPage'));
const LandlordMaintenancePage = lazy(() => import('@/pages/landlord/MaintenancePage'));
const LandlordNotificationsPage = lazy(() => import('@/pages/landlord/NotificationsPage'));
const LandlordPaymentsPage = lazy(() => import('@/pages/landlord/PaymentsPage'));
const LandlordProfilePage = lazy(() => import('@/pages/landlord/ProfilePage'));
const LandlordPropertiesPage = lazy(() => import('@/pages/landlord/PropertiesPage'));
const LandlordPropertyDetailPage = lazy(() => import('@/pages/landlord/PropertyDetailPage'));
const LandlordPropertyEditPage = lazy(() => import('@/pages/landlord/PropertyEditPage'));
const LandlordPropertyNewPage = lazy(() => import('@/pages/landlord/PropertyNewPage'));
const LandlordServiceBillDetailPage = lazy(() => import('@/pages/landlord/ServiceBillDetailPage'));
const LandlordServiceBillNewPage = lazy(() => import('@/pages/landlord/ServiceBillNewPage'));
const LandlordServiceBillsPage = lazy(() => import('@/pages/landlord/ServiceBillsPage'));
const LandlordTenantDetailPage = lazy(() => import('@/pages/landlord/TenantDetailPage'));

const PaymentsSandboxCheckoutPage = lazy(() => import('@/pages/PaymentsSandboxCheckoutPage'));

const TenantContractPage = lazy(() => import('@/pages/tenant/ContractPage'));
const TenantDashboardPage = lazy(() => import('@/pages/tenant/DashboardPage'));
const TenantInventoryDetailPage = lazy(() => import('@/pages/tenant/InventoryDetailPage'));
const TenantMaintenanceDetailPage = lazy(() => import('@/pages/tenant/MaintenanceDetailPage'));
const TenantMaintenanceNewPage = lazy(() => import('@/pages/tenant/MaintenanceNewPage'));
const TenantMaintenancePage = lazy(() => import('@/pages/tenant/MaintenancePage'));
const TenantNotificationsPage = lazy(() => import('@/pages/tenant/NotificationsPage'));
const TenantPaymentPayPage = lazy(() => import('@/pages/tenant/PaymentPayPage'));
const TenantPaymentsPage = lazy(() => import('@/pages/tenant/PaymentsPage'));
const TenantProfilePage = lazy(() => import('@/pages/tenant/ProfilePage'));
const TenantServiceBillNewPage = lazy(() => import('@/pages/tenant/ServiceBillNewPage'));
const TenantServiceBillsPage = lazy(() => import('@/pages/tenant/ServiceBillsPage'));

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  // ─── Rutas públicas de autenticación (sección 8.1) ──────────────────────
  {
    element: <RedirectIfAuthenticated />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  { path: '/magic-link', element: <MagicLinkPage /> },
  { path: '/magic-link/verify', element: <MagicLinkVerifyPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/invite/:token', element: <InvitePage /> },
  // Simulador dev del checkout de ePayco (sección 9.1) — público: en producción
  // esta URL nunca se usa, ePayco redirige a su propio checkout.
  { path: '/payments/sandbox-checkout', element: <PaymentsSandboxCheckoutPage /> },

  // ─── Rutas privadas por rol ──────────────────────────────────────────────
  {
    element: <PrivateRoute allowedRoles={[USER_ROLE.LANDLORD, USER_ROLE.PROPERTY_OWNER]} />,
    children: [
      { path: '/landlord/dashboard', element: <LandlordDashboardPage /> },
      { path: '/landlord/profile', element: <LandlordProfilePage /> },
      // Inmuebles (Bloque 4, sección 8.2).
      { path: '/landlord/properties', element: <LandlordPropertiesPage /> },
      { path: '/landlord/properties/new', element: <LandlordPropertyNewPage /> },
      { path: '/landlord/properties/:id', element: <LandlordPropertyDetailPage /> },
      { path: '/landlord/properties/:id/edit', element: <LandlordPropertyEditPage /> },
      // Contratos (Bloque 5, sección 8.2).
      { path: '/landlord/contracts', element: <LandlordContractsPage /> },
      { path: '/landlord/contracts/new', element: <LandlordContractNewPage /> },
      { path: '/landlord/contracts/:id', element: <LandlordContractDetailPage /> },
      // Inventario (Bloque 6, sección 8.2).
      { path: '/landlord/inventory/new/:contractId', element: <LandlordInventoryNewPage /> },
      { path: '/landlord/inventory/:id', element: <LandlordInventoryDetailPage /> },
      // Pagos (Bloque 7, sección 8.2).
      { path: '/landlord/payments', element: <LandlordPaymentsPage /> },
      // Servicios públicos con OCR (Bloque 9, sección 8.2).
      { path: '/landlord/service-bills', element: <LandlordServiceBillsPage /> },
      { path: '/landlord/service-bills/new', element: <LandlordServiceBillNewPage /> },
      { path: '/landlord/service-bills/:id', element: <LandlordServiceBillDetailPage /> },
      // Mantenimiento con análisis IA (Bloque 10, sección 8.2).
      { path: '/landlord/maintenance', element: <LandlordMaintenancePage /> },
      { path: '/landlord/maintenance/new', element: <LandlordMaintenanceNewPage /> },
      { path: '/landlord/maintenance/:id', element: <LandlordMaintenanceDetailPage /> },
      // Notificaciones (Bloque 8, sección 8.2).
      { path: '/landlord/notifications', element: <LandlordNotificationsPage /> },
      // Perfil de calificaciones del arrendatario (Bloque 12, sección 8.2).
      { path: '/landlord/tenants/:tenantId', element: <LandlordTenantDetailPage /> },
    ],
  },
  {
    element: <PrivateRoute allowedRoles={[USER_ROLE.TENANT]} />,
    children: [
      { path: '/tenant/dashboard', element: <TenantDashboardPage /> },
      { path: '/tenant/contract', element: <TenantContractPage /> },
      { path: '/tenant/inventory/:id', element: <TenantInventoryDetailPage /> },
      // Pagos (Bloque 7, sección 8.3).
      { path: '/tenant/payments', element: <TenantPaymentsPage /> },
      { path: '/tenant/payments/:id/pay', element: <TenantPaymentPayPage /> },
      // Servicios públicos con OCR (Bloque 9, sección 8.3).
      { path: '/tenant/service-bills', element: <TenantServiceBillsPage /> },
      { path: '/tenant/service-bills/new', element: <TenantServiceBillNewPage /> },
      // Mantenimiento con análisis IA (Bloque 10, sección 8.3).
      { path: '/tenant/maintenance', element: <TenantMaintenancePage /> },
      { path: '/tenant/maintenance/new', element: <TenantMaintenanceNewPage /> },
      { path: '/tenant/maintenance/:id', element: <TenantMaintenanceDetailPage /> },
      { path: '/tenant/profile', element: <TenantProfilePage /> },
      // Notificaciones (Bloque 8, sección 8.3).
      { path: '/tenant/notifications', element: <TenantNotificationsPage /> },
    ],
  },
  {
    element: <PrivateRoute allowedRoles={[USER_ROLE.AGENCY_ADMIN, USER_ROLE.AGENT]} />,
    children: [
      { path: '/agency/dashboard', element: <AgencyDashboardPage /> },
      { path: '/agency/settings', element: <AgencySettingsPage /> },
      // Reportes consolidados (Bloque 13, sección 8.4) — la ruta admite ambos roles porque
      // AgencyReportsPage muestra su propio mensaje de acceso restringido para AGENT en vez
      // de depender de la redirección silenciosa de PrivateRoute (no está en su navegación).
      { path: '/agency/reports', element: <AgencyReportsPage /> },
      // Inmuebles (Bloque 4, sección 8.4) — mismas vistas del arrendador con prefijo /agency.
      { path: '/agency/properties', element: <AgencyPropertiesPage /> },
      { path: '/agency/properties/new', element: <AgencyPropertyNewPage /> },
      { path: '/agency/properties/:id', element: <AgencyPropertyDetailPage /> },
      { path: '/agency/properties/:id/edit', element: <AgencyPropertyEditPage /> },
      // Contratos (Bloque 5, sección 8.4) — mismas vistas del arrendador con prefijo /agency.
      { path: '/agency/contracts', element: <AgencyContractsPage /> },
      { path: '/agency/contracts/new', element: <AgencyContractNewPage /> },
      { path: '/agency/contracts/:id', element: <AgencyContractDetailPage /> },
      // Inventario (Bloque 6, sección 8.4) — mismas vistas del arrendador con prefijo /agency.
      { path: '/agency/inventory/new/:contractId', element: <AgencyInventoryNewPage /> },
      { path: '/agency/inventory/:id', element: <AgencyInventoryDetailPage /> },
      // Pagos (Bloque 7, sección 8.4).
      { path: '/agency/payments', element: <AgencyPaymentsPage /> },
      // Servicios públicos con OCR (Bloque 9, sección 8.4).
      { path: '/agency/service-bills', element: <AgencyServiceBillsPage /> },
      { path: '/agency/service-bills/new', element: <AgencyServiceBillNewPage /> },
      { path: '/agency/service-bills/:id', element: <AgencyServiceBillDetailPage /> },
      // Mantenimiento con análisis IA (Bloque 10, sección 8.4).
      { path: '/agency/maintenance', element: <AgencyMaintenancePage /> },
      { path: '/agency/maintenance/new', element: <AgencyMaintenanceNewPage /> },
      { path: '/agency/maintenance/:id', element: <AgencyMaintenanceDetailPage /> },
      // Notificaciones (Bloque 8, sección 8.4).
      { path: '/agency/notifications', element: <AgencyNotificationsPage /> },
      // Perfil de calificaciones del arrendatario (Bloque 12, sección 8.4).
      { path: '/agency/tenants/:tenantId', element: <AgencyTenantDetailPage /> },
    ],
  },
  {
    element: <PrivateRoute allowedRoles={[USER_ROLE.AGENCY_ADMIN]} />,
    children: [{ path: '/agency/agents', element: <AgencyAgentsPage /> }],
  },

  { path: '*', element: <NotFoundPage /> },
]);
