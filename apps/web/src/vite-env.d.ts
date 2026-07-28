/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_EPAYCO_PUBLIC_KEY: string;
  // La clave pública VAPID no se declara aquí: el frontend la obtiene en
  // runtime desde `GET /api/notifications/push/vapid-public-key`, para no
  // desincronizar el par de claves entre backend y frontend.
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
