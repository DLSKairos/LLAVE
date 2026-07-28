import type { ServiceType } from '../constants/enums.constants';
import type { ServiceBillStatus } from '../constants/service-bill.constants';

/**
 * Recibo de servicio público, compartido entre frontend y backend. Refleja
 * el modelo `ServiceBill` de prisma/schema.prisma (sin las relaciones).
 * `photoUrl` siempre llega como URL firmada (regla absoluta #9). Los campos
 * `ai*` quedan en `null` si el análisis de IA falló al subir el recibo (el
 * recibo queda pendiente de corrección manual, ver `ServiceBillsService.create`).
 */
export interface ServiceBill {
  id: string;
  propertyId: string;
  serviceType: ServiceType;
  photoUrl: string;
  totalAmount: number;
  dueDate: string;
  billingPeriod: string;
  aiCompany: string | null;
  aiAmount: number | null;
  aiDueDate: string | null;
  aiPeriod: string | null;
  aiConfidence: number | null;
  status: ServiceBillStatus;
  createdAt: string;
  updatedAt: string;
}

/** División de un recibo entre las unidades del inmueble (`ServiceBillSplit`). */
export interface ServiceBillSplit {
  id: string;
  serviceBillId: string;
  tenantId: string;
  unitName: string;
  persons: number;
  amount: number;
  notifiedAt: string | null;
  createdAt: string;
}

/** `POST/GET/PATCH /api/service-bills*` — siempre incluye los splits (vacío si aún no se ha dividido). */
export interface ServiceBillWithSplits extends ServiceBill {
  splits: ServiceBillSplit[];
}

/** Respuesta de `GET /api/service-bills/property/:propertyId`. */
export interface PaginatedServiceBills {
  items: ServiceBill[];
  total: number;
  page: number;
  limit: number;
}

/** Filtros/paginación de `GET /api/service-bills/property/:propertyId` (refleja `ListServiceBillsQueryDto`). */
export interface ServiceBillFilters {
  serviceType?: ServiceType;
  status?: ServiceBillStatus;
  page?: number;
  limit?: number;
}

/** Campos de texto de `POST /api/service-bills` (la foto viaja aparte, en el `FormData`). */
export interface CreateServiceBillPayload {
  propertyId: string;
  serviceType: ServiceType;
}

/** Payload de `PATCH /api/service-bills/:id` (refleja `UpdateServiceBillDto`). */
export interface UpdateServiceBillPayload {
  totalAmount?: number;
  dueDate?: string;
  billingPeriod?: string;
  serviceType?: ServiceType;
}
