import { clientsClaim } from 'workbox-core';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute, setCatchHandler } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';

/**
 * Service Worker propio de LLAVE (Bloque 8, sección 9.5; Bloque 14, puntos
 * 2-3 del documento maestro). Se compila con la estrategia `injectManifest`
 * de `vite-plugin-pwa` (ver `vite.config.ts`): Workbox se encarga del
 * precaché de assets (igual que con `generateSW`) y este archivo agrega la
 * lógica propia que `generateSW` no permite personalizar:
 *   - `push` / `notificationclick`: Web Push (ver más abajo).
 *   - Runtime caching de imágenes con URLs firmadas (CacheFirst) y fallback
 *     offline en la navegación (NavigationRoute + `setCatchHandler`).
 */
declare const self: ServiceWorkerGlobalScope;

self.skipWaiting();
clientsClaim();

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

const OFFLINE_FALLBACK_URL = '/offline.html';

// ─── Runtime caching: imágenes con URLs firmadas (Bloque 14, punto 3) ──────
//
// `Property.photos`, las fotos de mantenimiento e inventario y las fotos de
// recibos de servicio siempre llegan como URLs firmadas con expiración de 1
// hora (regla absoluta #9, sección 9.2): en local dev bajo
// `/api/uploads/...` (`StorageService`, modo desarrollo) y en producción
// bajo el dominio de Supabase Storage. Como cada URL firmada incluye un
// token/expiración distinto en el query string, una URL vieja simplemente
// deja de pedirse de nuevo cuando el backend entrega una firma nueva — no
// hay riesgo de servir una imagen "vieja" con datos incorrectos, solo de
// mantener en caché una URL cuya firma ya expiró, por eso `maxAgeSeconds`
// queda por debajo de la expiración de 1 hora de las firmas.
registerRoute(
  ({ request, url }) =>
    request.destination === 'image' &&
    (url.pathname.startsWith('/api/uploads/') || url.hostname.endsWith('.supabase.co')),
  new CacheFirst({
    cacheName: 'llave-images',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 120, maxAgeSeconds: 50 * 60 }),
    ],
  }),
);

// ─── Runtime caching del API: decisión de alcance (Bloque 14, punto 3) ─────
//
// A propósito NO se agrega una ruta `NetworkFirst` genérica para `GET
// /api/**`: la mayoría de esos endpoints devuelven datos sensibles a
// frescura o a la sesión activa (pagos, contratos, notificaciones, `/auth/me`)
// y excluirlos de forma segura implicaría mantener y sincronizar a mano una
// lista de exclusión contra los ~40 endpoints de la sección 7, con el riesgo
// de que un endpoint nuevo quede cacheado sin querer y filtre datos de un
// usuario a otro en un dispositivo compartido. El costo de acertar mal ahí
// (dinero, datos de otro usuario) es mayor que el beneficio de un caché
// corto, así que el runtime caching del API queda limitado a las imágenes de
// arriba, que no tienen ese riesgo.

// ─── Navegación offline (Bloque 14, punto 3) ───────────────────────────────
//
// `NavigationRoute` intercepta todas las navegaciones (F5, links directos,
// deep links de notificaciones push) con `NetworkFirst`: si el usuario tiene
// internet, siempre ve la versión más reciente; si el `fetch` falla (sin
// conexión) y tampoco hay nada en caché para esa URL exacta, el manejador
// lanza un error que sube a `setCatchHandler`, que responde con
// `offline.html` (precacheado por `precacheAndRoute`, ver `public/offline.html`).
registerRoute(
  new NavigationRoute(
    new NetworkFirst({
      cacheName: 'llave-pages',
      networkTimeoutSeconds: 10,
      // Límite de crecimiento: la app tiene muchas rutas dinámicas
      // (`/landlord/properties/:id`, `/tenant/contracts/:id`, ...) y cada URL
      // distinta visitada con recarga completa se acumularía en esta caché sin
      // tope. Se limita a 50 documentos con expiración de 7 días.
      plugins: [new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 7 * 24 * 60 * 60 })],
    }),
  ),
);

setCatchHandler(async ({ request }) => {
  if (typeof request !== 'string' && request.destination === 'document') {
    const offlinePage = await matchPrecache(OFFLINE_FALLBACK_URL);
    if (offlinePage) return offlinePage;
  }
  return Response.error();
});

/** Forma del payload enviado por `WebPushService.send()` (siempre JSON). */
interface PushPayload {
  title: string;
  body: string;
  url: string;
}

const DEFAULT_PUSH_TITLE = 'LLAVE';
const DEFAULT_ICON_URL = '/icons/icon-192.png';

function parsePushPayload(event: PushEvent): PushPayload {
  try {
    const parsed: unknown = event.data?.json();
    if (parsed && typeof parsed === 'object' && 'title' in parsed && 'body' in parsed) {
      const candidate = parsed as Partial<PushPayload>;
      return {
        title: candidate.title ?? DEFAULT_PUSH_TITLE,
        body: candidate.body ?? '',
        url: candidate.url ?? '/',
      };
    }
  } catch {
    // El payload no era JSON válido: se cae al valor por defecto abajo.
  }
  return { title: DEFAULT_PUSH_TITLE, body: event.data?.text() ?? '', url: '/' };
}

self.addEventListener('push', (event: PushEvent) => {
  const payload = parsePushPayload(event);

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: DEFAULT_ICON_URL,
      badge: DEFAULT_ICON_URL,
      data: { url: payload.url },
    }),
  );
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();

  const targetUrl = (event.notification.data as { url?: string } | undefined)?.url ?? '/';

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const targetOrigin = self.location.origin;
      const existingClient = allClients.find((client) => {
        try {
          return new URL(client.url).href === new URL(targetUrl, targetOrigin).href;
        } catch {
          return false;
        }
      });

      if (existingClient) {
        await existingClient.focus();
        return;
      }

      const anyLlaveClient = allClients[0];
      if (anyLlaveClient) {
        await anyLlaveClient.navigate(targetUrl);
        await anyLlaveClient.focus();
        return;
      }

      await self.clients.openWindow(targetUrl);
    })(),
  );
});
