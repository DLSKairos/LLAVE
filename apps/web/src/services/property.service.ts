import type {
  ApiSuccessResponse,
  CreatePropertyPayload,
  PaginatedProperties,
  PaginatedTimelineEvents,
  Property,
  PropertyFilters,
  UpdatePropertyPayload,
} from '@llave/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

const PROPERTIES_BASE_PATH = '/api/properties';
const PROPERTIES_QUERY_KEY = ['properties'] as const;

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function fetchProperties(filters: PropertyFilters): Promise<PaginatedProperties> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaginatedProperties>>(PROPERTIES_BASE_PATH, {
      params: filters,
    }),
  );
}

function fetchProperty(id: string): Promise<Property> {
  return unwrap(apiClient.get<ApiSuccessResponse<Property>>(`${PROPERTIES_BASE_PATH}/${id}`));
}

function createProperty(dto: CreatePropertyPayload): Promise<Property> {
  return unwrap(apiClient.post<ApiSuccessResponse<Property>>(PROPERTIES_BASE_PATH, dto));
}

function updateProperty({
  id,
  dto,
}: {
  id: string;
  dto: UpdatePropertyPayload;
}): Promise<Property> {
  return unwrap(
    apiClient.patch<ApiSuccessResponse<Property>>(`${PROPERTIES_BASE_PATH}/${id}`, dto),
  );
}

function deleteProperty(id: string): Promise<{ deleted: true }> {
  return unwrap(
    apiClient.delete<ApiSuccessResponse<{ deleted: true }>>(`${PROPERTIES_BASE_PATH}/${id}`),
  );
}

function uploadPropertyPhotos({ id, files }: { id: string; files: File[] }): Promise<Property> {
  const formData = new FormData();
  files.forEach((file) => formData.append('photos', file));

  return unwrap(
    apiClient.post<ApiSuccessResponse<Property>>(`${PROPERTIES_BASE_PATH}/${id}/photos`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  );
}

function deletePropertyPhoto({
  id,
  photoPath,
}: {
  id: string;
  photoPath: string;
}): Promise<Property> {
  return unwrap(
    apiClient.delete<ApiSuccessResponse<Property>>(
      `${PROPERTIES_BASE_PATH}/${id}/photos/${encodeURIComponent(photoPath)}`,
    ),
  );
}

function fetchPropertyTimeline({
  id,
  page,
  limit,
}: {
  id: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedTimelineEvents> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaginatedTimelineEvents>>(
      `${PROPERTIES_BASE_PATH}/${id}/timeline`,
      { params: { page, limit } },
    ),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/** Lista paginada de inmuebles (con filtros de tipo, estado y ciudad). */
export function useProperties(filters: PropertyFilters) {
  return useQuery({
    queryKey: [...PROPERTIES_QUERY_KEY, 'list', filters],
    queryFn: () => fetchProperties(filters),
    placeholderData: keepPreviousData,
  });
}

/** Detalle de un inmueble. */
export function useProperty(id: string | undefined) {
  return useQuery({
    queryKey: [...PROPERTIES_QUERY_KEY, id],
    queryFn: () => fetchProperty(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createProperty,
    onSuccess: (property) => {
      queryClient.setQueryData([...PROPERTIES_QUERY_KEY, property.id], property);
      void queryClient.invalidateQueries({ queryKey: [...PROPERTIES_QUERY_KEY, 'list'] });
    },
  });
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateProperty,
    onSuccess: (property) => {
      queryClient.setQueryData([...PROPERTIES_QUERY_KEY, property.id], property);
      void queryClient.invalidateQueries({ queryKey: [...PROPERTIES_QUERY_KEY, 'list'] });
    },
  });
}

export function useDeleteProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteProperty,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PROPERTIES_QUERY_KEY });
    },
  });
}

export function useUploadPropertyPhotos() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadPropertyPhotos,
    onSuccess: (property) => {
      queryClient.setQueryData([...PROPERTIES_QUERY_KEY, property.id], property);
      void queryClient.invalidateQueries({ queryKey: [...PROPERTIES_QUERY_KEY, 'list'] });
    },
  });
}

export function useDeletePropertyPhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePropertyPhoto,
    onSuccess: (property) => {
      queryClient.setQueryData([...PROPERTIES_QUERY_KEY, property.id], property);
      void queryClient.invalidateQueries({ queryKey: [...PROPERTIES_QUERY_KEY, 'list'] });
    },
  });
}

/** Línea de tiempo de un inmueble, paginada y ordenada desc por fecha. */
export function usePropertyTimeline(
  id: string | undefined,
  { page, limit }: { page?: number; limit?: number } = {},
) {
  return useQuery({
    queryKey: [...PROPERTIES_QUERY_KEY, id, 'timeline', page, limit],
    queryFn: () => fetchPropertyTimeline({ id: id as string, page, limit }),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  });
}
