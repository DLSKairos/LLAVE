import { Injectable } from '@nestjs/common';
import { Prisma, TimelineEvent } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface RecordTimelineEventParams {
  propertyId: string;
  type: string;
  title: string;
  description?: string;
  metadata?: Prisma.InputJsonValue;
  occurredAt?: Date;
}

export interface PaginatedTimelineEvents {
  items: TimelineEvent[];
  total: number;
  page: number;
  limit: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

/**
 * Registra y consulta la línea de tiempo (`TimelineEvent`) de un inmueble
 * (regla absoluta #11: "cada acción relevante registra un TimelineEvent").
 *
 * Es un servicio de propósito general, inyectable desde cualquier módulo
 * (properties en el Bloque 4; contratos, pagos, mantenimiento y reseñas en
 * bloques futuros) sin duplicar esta lógica.
 */
@Injectable()
export class TimelineService {
  constructor(private readonly prisma: PrismaService) {}

  /** Registra un evento. Nunca debe interrumpir la operación que lo dispara. */
  async record(params: RecordTimelineEventParams): Promise<TimelineEvent> {
    return this.prisma.timelineEvent.create({
      data: {
        propertyId: params.propertyId,
        type: params.type,
        title: params.title,
        description: params.description,
        metadata: params.metadata,
        occurredAt: params.occurredAt ?? new Date(),
      },
    });
  }

  /** GET /api/properties/:id/timeline — orden desc por `occurredAt`, paginado. */
  async findByProperty(
    propertyId: string,
    page: number = DEFAULT_PAGE,
    limit: number = DEFAULT_LIMIT,
  ): Promise<PaginatedTimelineEvents> {
    const [items, total] = await Promise.all([
      this.prisma.timelineEvent.findMany({
        where: { propertyId },
        orderBy: { occurredAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.timelineEvent.count({ where: { propertyId } }),
    ]);

    return { items, total, page, limit };
  }
}
