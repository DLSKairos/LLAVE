import { UserRole } from '@prisma/client';

/**
 * Nombre de la cookie httpOnly donde viaja el refresh token.
 *
 * NOTA: se define localmente en apps/api (en lugar de importar desde
 * @llave/shared) porque el paquete compartido se publica como ESM puro y
 * apps/api compila a CommonJS — mezclarlos rompe la resolución de módulos
 * en tiempo de ejecución. El valor se mantiene sincronizado a mano con
 * packages/shared/src/constants/app.constants.ts.
 */
export const REFRESH_TOKEN_COOKIE_NAME = 'llave_refresh_token';

/** Path del cookie del refresh token: solo viaja hacia el módulo de auth. */
export const REFRESH_TOKEN_COOKIE_PATH = '/api/auth';

/**
 * Roles habilitados para auto-registro (POST /api/auth/register).
 * TENANT y AGENT se crean únicamente por invitación (Bloque 3).
 */
export const SELF_REGISTERABLE_ROLES: readonly UserRole[] = [
  UserRole.LANDLORD,
  UserRole.AGENCY_ADMIN,
];

/** Duración de validez de un magic link, en minutos. */
export const MAGIC_LINK_EXPIRATION_MINUTES = 15;

/**
 * Duración de validez de un token de invitación (arrendatario o agente), en
 * días. Se reutiliza el modelo `MagicLink` — mismo mecanismo de un solo uso,
 * solo cambia la ventana de expiración.
 */
export const INVITATION_EXPIRATION_DAYS = 7;

/** Duración de validez de un token de reset de contraseña. */
export const PASSWORD_RESET_EXPIRES_IN = '15m';

/** Propósito embebido en el JWT de reset de contraseña, para evitar que un
 * access token normal se reutilice como token de reset. */
export const PASSWORD_RESET_TOKEN_PURPOSE = 'password-reset';
