import type {
  ApiSuccessResponse,
  CreateMaintenanceRequestPayload,
  MaintenanceFilters,
  MaintenanceRequestWithHistory,
  PaginatedMaintenanceRequests,
  UpdateMaintenanceStatusPayload,
} from '@llave/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

const MAINTENANCE_BASE_PATH = '/api/maintenance';
const MAINTENANCE_QUERY_KEY = ['maintenance'] as const;

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

function buildPhotosFormData(dto: CreateMaintenanceRequestPayload, photos: File[]): FormData {
  const formData = new FormData();
  formData.append('propertyId', dto.propertyId);
  formData.append('description', dto.description);
  formData.append('urgencyReported', dto.urgencyReported);
  photos.forEach((photo) => formData.append('photos', photo));
  return formData;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function createMaintenanceRequest({
  dto,
  photos,
}: {
  dto: CreateMaintenanceRequestPayload;
  photos: File[];
}): Promise<MaintenanceRequestWithHistory> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<MaintenanceRequestWithHistory>>(
      MAINTENANCE_BASE_PATH,
      buildPhotosFormData(dto, photos),
      { headers: { 'Content-Type': 'multipart/form-data' } },
    ),
  );
}

function fetchMaintenanceRequests(
  filters: MaintenanceFilters,
): Promise<PaginatedMaintenanceRequests> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaginatedMaintenanceRequests>>(MAINTENANCE_BASE_PATH, {
      params: filters,
    }),
  );
}

function fetchMaintenanceByProperty({
  propertyId,
  filters,
}: {
  propertyId: string;
  filters: MaintenanceFilters;
}): Promise<PaginatedMaintenanceRequests> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaginatedMaintenanceRequests>>(
      `${MAINTENANCE_BASE_PATH}/property/${propertyId}`,
      { params: filters },
    ),
  );
}

function fetchMaintenanceRequest(id: string): Promise<MaintenanceRequestWithHistory> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<MaintenanceRequestWithHistory>>(
      `${MAINTENANCE_BASE_PATH}/${id}`,
    ),
  );
}

function updateMaintenanceStatus({
  id,
  dto,
}: {
  id: string;
  dto: UpdateMaintenanceStatusPayload;
}): Promise<MaintenanceRequestWithHistory> {
  return unwrap(
    apiClient.patch<ApiSuccessResponse<MaintenanceRequestWithHistory>>(
      `${MAINTENANCE_BASE_PATH}/${id}/status`,
      dto,
    ),
  );
}

function addMaintenancePhotos({
  id,
  photos,
}: {
  id: string;
  photos: File[];
}): Promise<MaintenanceRequestWithHistory> {
  const formData = new FormData();
  photos.forEach((photo) => formData.append('photos', photo));

  return unwrap(
    apiClient.post<ApiSuccessResponse<MaintenanceRequestWithHistory>>(
      `${MAINTENANCE_BASE_PATH}/${id}/photos`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    ),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/** Reportes de mantenimiento visibles según el rol (sección 8.2/8.3/8.4, Bloque 10). */
export function useMaintenanceRequests(filters: MaintenanceFilters = {}) {
  return useQuery({
    queryKey: [...MAINTENANCE_QUERY_KEY, 'list', filters],
    queryFn: () => fetchMaintenanceRequests(filters),
    placeholderData: keepPreviousData,
  });
}

/** Reportes de mantenimiento de un inmueble puntual (tab "Mantenimiento" del detalle de inmueble). */
export function useMaintenanceByProperty(
  propertyId: string | undefined,
  filters: MaintenanceFilters = {},
) {
  return useQuery({
    queryKey: [...MAINTENANCE_QUERY_KEY, 'byProperty', propertyId, filters],
    queryFn: () => fetchMaintenanceByProperty({ propertyId: propertyId as string, filters }),
    enabled: Boolean(propertyId),
    placeholderData: keepPreviousData,
  });
}

/** Detalle de un reporte, con fotos firmadas, análisis de IA e historial de estados. */
export function useMaintenanceRequest(id: string | undefined) {
  return useQuery({
    queryKey: [...MAINTENANCE_QUERY_KEY, 'detail', id],
    queryFn: () => fetchMaintenanceRequest(id as string),
    enabled: Boolean(id),
  });
}

/** Actualiza la caché del detalle y refresca ambos listados (global y por inmueble). */
function syncMaintenanceCache(
  queryClient: ReturnType<typeof useQueryClient>,
  request: MaintenanceRequestWithHistory,
): void {
  queryClient.setQueryData([...MAINTENANCE_QUERY_KEY, 'detail', request.id], request);
  void queryClient.invalidateQueries({ queryKey: [...MAINTENANCE_QUERY_KEY, 'list'] });
  void queryClient.invalidateQueries({
    queryKey: [...MAINTENANCE_QUERY_KEY, 'byProperty', request.propertyId],
  });
}

/** `POST /api/maintenance` — sube las fotos del daño y dispara el análisis automático de IA (sección 9.3). */
export function useCreateMaintenanceRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createMaintenanceRequest,
    onSuccess: (request) => syncMaintenanceCache(queryClient, request),
  });
}

/** `PATCH /api/maintenance/:id/status` — avanza el estado del reporte (landlord/staff, o el reportero solo a `SOLVED`). */
export function useUpdateMaintenanceStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMaintenanceStatus,
    onSuccess: (request) => syncMaintenanceCache(queryClient, request),
  });
}

/** `POST /api/maintenance/:id/photos` — agrega fotos adicionales mientras el reporte no esté resuelto. */
export function useAddMaintenancePhotos() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addMaintenancePhotos,
    onSuccess: (request) => syncMaintenanceCache(queryClient, request),
  });
}
