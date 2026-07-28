import type { PropertyStatus, PropertyType, ServiceMode } from '../constants/enums.constants';

/**
 * Representación de un inmueble, compartida entre frontend y backend.
 * Refleja el modelo `Property` de prisma/schema.prisma (sin las
 * relaciones). El campo `photos` siempre llega como URLs firmadas (regla
 * absoluta #9 del documento maestro) — nunca los paths crudos del storage.
 */
export interface Property {
  id: string;
  name: string;
  address: string;
  city: string;
  type: PropertyType;
  status: PropertyStatus;
  photos: string[];
  description: string | null;
  serviceMode: ServiceMode;
  serviceUnits: number;
  landlordId: string;
  agencyId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Respuesta de `GET /api/properties`. */
export interface PaginatedProperties {
  items: Property[];
  total: number;
  page: number;
  limit: number;
}

/** Filtros/paginación de `GET /api/properties`. */
export interface PropertyFilters {
  type?: PropertyType;
  status?: PropertyStatus;
  city?: string;
  page?: number;
  limit?: number;
}

/** Payload de `POST /api/properties` (refleja `CreatePropertyDto`). */
export interface CreatePropertyPayload {
  name: string;
  address: string;
  city: string;
  type: PropertyType;
  description?: string;
  serviceMode?: ServiceMode;
  serviceUnits?: number;
}

/** Payload de `PATCH /api/properties/:id` (refleja `UpdatePropertyDto`). */
export interface UpdatePropertyPayload {
  name?: string;
  address?: string;
  city?: string;
  type?: PropertyType;
  description?: string;
  serviceMode?: ServiceMode;
  serviceUnits?: number;
  status?: PropertyStatus;
}

/** Evento de la línea de tiempo de un inmueble (`TimelineEvent` en prisma/schema.prisma). */
export interface PropertyTimelineEvent {
  id: string;
  propertyId: string;
  type: string;
  title: string;
  description: string | null;
  metadata: unknown;
  occurredAt: string;
  createdAt: string;
}

/** Respuesta de `GET /api/properties/:id/timeline`. */
export interface PaginatedTimelineEvents {
  items: PropertyTimelineEvent[];
  total: number;
  page: number;
  limit: number;
}
