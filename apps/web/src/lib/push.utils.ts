/**
 * Convierte la llave pública VAPID (base64 URL-safe, tal como la entrega
 * `GET /api/notifications/push/vapid-public-key`) al `Uint8Array` que exige
 * `PushManager.subscribe({ applicationServerKey })` (sección 9.5, paso 2).
 *
 * El tipo de retorno se fija explícitamente a `Uint8Array<ArrayBuffer>`
 * (en vez del alias `Uint8Array`, que en TypeScript 5.7+ resuelve a
 * `Uint8Array<ArrayBufferLike>` por defecto) porque `BufferSource` —el tipo
 * que exige `applicationServerKey`— solo acepta vistas respaldadas por un
 * `ArrayBuffer` concreto, no por cualquier `ArrayBufferLike`.
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

/** Forma mínima de `PushSubscriptionJSON` que necesitamos enviar al backend. */
export interface PushSubscriptionPayload {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/**
 * Extrae `{ endpoint, keys }` de un `PushSubscription` del navegador,
 * validando que traiga las llaves de cifrado (siempre las trae en
 * navegadores compatibles, pero `toJSON()` las tipa como opcionales).
 */
export function toSubscriptionPayload(subscription: PushSubscription): PushSubscriptionPayload {
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error(
      'La suscripción push del navegador no incluyó las llaves de cifrado esperadas.',
    );
  }
  return { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } };
}
