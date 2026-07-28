import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marca una ruta o controlador como público, exento del `JwtAuthGuard`
 * global. Uso: `@Public()` sobre el handler o la clase del controlador.
 */
export const Public = (): ReturnType<typeof SetMetadata> => SetMetadata(IS_PUBLIC_KEY, true);
