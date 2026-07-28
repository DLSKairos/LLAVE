/**
 * Configuración tipada de la aplicación, cargada por @nestjs/config a
 * partir de las variables de entorno (ver apps/api/.env.example).
 */
export interface AppConfig {
  nodeEnv: string;
  port: number;
  frontendUrl: string;
  corsOrigin: string;
  database: {
    url: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
    refreshSecret: string;
    refreshExpiresIn: string;
  };
  supabase: {
    url: string;
    serviceKey: string;
    bucketName: string;
  };
  epayco: {
    publicKey: string;
    privateKey: string;
    pKey: string;
    test: boolean;
  };
  anthropic: {
    apiKey: string;
    model: string;
  };
  resend: {
    apiKey: string;
    fromEmail: string;
  };
  vapid: {
    publicKey: string;
    privateKey: string;
    subject: string;
  };
  /** IPC (Bloque 11), ver `IpcService.getCurrentIpc`. */
  ipc: {
    /** URL de un servicio/proxy que exponga el IPC del DANE (ver formato esperado en `IpcService`). */
    daneUrl: string | null;
    /** Porcentaje manual configurable, ej. "5.2". */
    ratePercent: number | null;
    /** Año calendario al que corresponde `ratePercent` (Ley 820 de 2003: el año anterior al reajuste). */
    year: number | null;
  };
}

/** `undefined`/vacío/placeholder `"..."` → `null`; de lo contrario el número parseado, o `null` si no es válido. */
function parseOptionalFloat(value: string | undefined): number | null {
  if (!value || value.trim() === '' || value.trim() === '...') {
    return null;
  }
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Igual que `parseOptionalFloat` pero como entero (usado para `IPC_YEAR`). */
function parseOptionalInt(value: string | undefined): number | null {
  if (!value || value.trim() === '' || value.trim() === '...') {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export default (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  database: {
    url: process.env.DATABASE_URL ?? '',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? '',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },
  supabase: {
    url: process.env.SUPABASE_URL ?? '',
    serviceKey: process.env.SUPABASE_SERVICE_KEY ?? '',
    bucketName: process.env.SUPABASE_BUCKET_NAME ?? 'llave-storage',
  },
  epayco: {
    publicKey: process.env.EPAYCO_PUBLIC_KEY ?? '',
    privateKey: process.env.EPAYCO_PRIVATE_KEY ?? '',
    pKey: process.env.EPAYCO_P_KEY ?? '',
    test: process.env.EPAYCO_TEST === 'true',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY ?? '',
    model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6',
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY ?? '',
    fromEmail: process.env.RESEND_FROM_EMAIL ?? 'noreply@llave.app',
  },
  vapid: {
    publicKey: process.env.VAPID_PUBLIC_KEY ?? '',
    privateKey: process.env.VAPID_PRIVATE_KEY ?? '',
    subject: process.env.VAPID_SUBJECT ?? 'mailto:hola@llave.app',
  },
  ipc: {
    daneUrl:
      process.env.IPC_DANE_URL && process.env.IPC_DANE_URL.trim() !== ''
        ? process.env.IPC_DANE_URL
        : null,
    ratePercent: parseOptionalFloat(process.env.IPC_RATE_PERCENT),
    year: parseOptionalInt(process.env.IPC_YEAR),
  },
});
