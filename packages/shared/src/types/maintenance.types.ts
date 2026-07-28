import type {
  MaintenanceResponsibility,
  MaintenanceStatus,
  MaintenanceUrgency,
} from '../constants/enums.constants';

/**
 * Una solución sugerida por la IA (`MaintenanceRequest.aiSolutions`, guardado
 * como `Json` en Prisma — sección 5/9.3). Hasta 3 por reporte, costos en COP.
 */
export interface MaintenanceSolution {
  description: string;
  complexity: string;
  costMin: number;
  costMax: number;
}

/** Entrada de `MaintenanceRequest.statusHistory` (modelo `MaintenanceStatusHistory`, sección 5). */
export interface MaintenanceStatusHistoryItem {
  id: string;
  requestId: string;
  status: MaintenanceStatus;
  updatedById: string;
  note: string | null;
  createdAt: string;
}

/**
 * Reporte de mantenimiento, compartido entre frontend y backend. Refleja el
 * modelo `MaintenanceRequest` de prisma/schema.prisma (sin relaciones). Las
 * fotos siempre llegan como URLs firmadas (regla absoluta #9). Los campos
 * `ai*` quedan en `null` si el análisis de IA falló al crear el reporte (ver
 * `MaintenanceService.create`) — el reporte queda `REPORTED` sin análisis,
 * listo para revisión manual.
 */
export interface MaintenanceRequest {
  id: string;
  propertyId: string;
  reportedById: string;
  photos: string[];
  description: string;
  urgencyReported: MaintenanceUrgency;
  status: MaintenanceStatus;
  aiDiagnosis: string | null;
  aiUrgencyAdjusted: MaintenanceUrgency | null;
  aiUrgencyReason: string | null;
  aiPossibleCause: string | null;
  aiResponsibility: MaintenanceResponsibility | null;
  aiTechnicianType: string | null;
  aiSolutions: MaintenanceSolution[] | null;
  aiAnalyzedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `POST/GET(:id)/PATCH(:id/status)/POST(:id/photos) /api/maintenance*` — siempre incluye el historial de estados. */
export interface MaintenanceRequestWithHistory extends MaintenanceRequest {
  statusHistory: MaintenanceStatusHistoryItem[];
}

/** Respuesta de `GET /api/maintenance` y `GET /api/maintenance/property/:propertyId`. */
export interface PaginatedMaintenanceRequests {
  items: MaintenanceRequest[];
  total: number;
  page: number;
  limit: number;
}

/** Filtros/paginación compartidos por ambos listados (refleja `ListMaintenanceQueryDto`). */
export interface MaintenanceFilters {
  urgency?: MaintenanceUrgency;
  status?: MaintenanceStatus;
  page?: number;
  limit?: number;
}

/** Campos de texto de `POST /api/maintenance` (las fotos viajan aparte, en el `FormData`). */
export interface CreateMaintenanceRequestPayload {
  propertyId: string;
  description: string;
  urgencyReported: MaintenanceUrgency;
}

/** Body de `PATCH /api/maintenance/:id/status` (refleja `UpdateMaintenanceStatusDto`). */
export interface UpdateMaintenanceStatusPayload {
  status: MaintenanceStatus;
  note?: string;
}
