import { USER_ROLE, type NotificationItem, type UserRole } from '@llave/shared';
import { getBasePathForRole } from '@/lib/routes';

/**
 * Valores conocidos de `Notification.relatedEntity` (sección 5, ver
 * `apps/api/src/common/constants/notification.constants.ts` →
 * `NOTIFICATION_RELATED_ENTITIES`). Se listan aquí solo como referencia: el
 * mapeo de abajo es tolerante a cualquier otro valor (cae a `null`, sin
 * enlace) para no romper si el backend agrega un tipo nuevo.
 */
const TENANT_ROLES: readonly UserRole[] = [USER_ROLE.TENANT];

/**
 * Resuelve a qué ruta debe navegar el usuario al hacer clic en una
 * notificación, según `relatedEntity`/`relatedId` (sección 3 del prompt del
 * Bloque 8: "mapa simple y tolerante"). Devuelve `null` si no hay una ruta
 * razonable (notificación sin entidad relacionada, o un tipo desconocido).
 */
export function resolveNotificationLink(
  notification: NotificationItem,
  role: UserRole,
): string | null {
  const { relatedEntity, relatedId } = notification;
  if (!relatedEntity || !relatedId) {
    return null;
  }

  const basePath = getBasePathForRole(role);
  const isTenant = TENANT_ROLES.includes(role);

  switch (relatedEntity) {
    case 'Payment':
      // El arrendatario puede pagar directamente; la página maneja con
      // gracia los estados "ya pagado"/"no disponible" (ver
      // `TenantPayPaymentView`). Arrendador e inmobiliaria no tienen una
      // vista de detalle por pago, así que van al listado.
      return isTenant ? `${basePath}/payments/${relatedId}/pay` : `${basePath}/payments`;
    case 'Contract':
      // El arrendatario solo tiene un contrato activo a la vez, sin ruta con id.
      return isTenant ? '/tenant/contract' : `${basePath}/contracts/${relatedId}`;
    case 'Property':
      // El arrendatario no tiene una vista de detalle de inmueble propia.
      return isTenant ? null : `${basePath}/properties/${relatedId}`;
    case 'ServiceBill':
      // El arrendatario no tiene una vista de detalle por recibo, ve el listado con su parte resaltada.
      return isTenant ? '/tenant/service-bills' : `${basePath}/service-bills/${relatedId}`;
    case 'MaintenanceRequest':
      // Los 3 roles tienen detalle propio de reporte de mantenimiento.
      return `${basePath}/maintenance/${relatedId}`;
    case 'TenantReview':
      // Solo el propio arrendatario recibe esta notificación (ver
      // `ReviewsService.notifyTenant`): `relatedId` es el id de la reseña,
      // no del arrendatario, así que se enlaza siempre a su propio perfil.
      return isTenant ? '/tenant/profile' : null;
    default:
      return null;
  }
}
