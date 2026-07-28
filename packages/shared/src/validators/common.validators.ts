import { z } from 'zod';

/** Id de tipo cuid generado por Prisma (`@default(cuid())`). */
export const cuidSchema = z.string().min(1, { message: 'Id requerido' });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
