import type {
  ApiSuccessResponse,
  CreateServiceBillPayload,
  PaginatedServiceBills,
  ServiceBillFilters,
  ServiceBillWithSplits,
  UpdateServiceBillPayload,
} from '@llave/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

const SERVICE_BILLS_BASE_PATH = '/api/service-bills';
const SERVICE_BILLS_QUERY_KEY = ['service-bills'] as const;

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function createServiceBill({
  dto,
  photo,
}: {
  dto: CreateServiceBillPayload;
  photo: File;
}): Promise<ServiceBillWithSplits> {
  const formData = new FormData();
  formData.append('propertyId', dto.propertyId);
  formData.append('serviceType', dto.serviceType);
  formData.append('photo', photo);

  return unwrap(
    apiClient.post<ApiSuccessResponse<ServiceBillWithSplits>>(SERVICE_BILLS_BASE_PATH, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  );
}

function fetchServiceBillsByProperty({
  propertyId,
  filters,
}: {
  propertyId: string;
  filters?: ServiceBillFilters;
}): Promise<PaginatedServiceBills> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaginatedServiceBills>>(
      `${SERVICE_BILLS_BASE_PATH}/property/${propertyId}`,
      { params: filters },
    ),
  );
}

function fetchServiceBill(id: string): Promise<ServiceBillWithSplits> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<ServiceBillWithSplits>>(`${SERVICE_BILLS_BASE_PATH}/${id}`),
  );
}

function updateServiceBill({
  id,
  dto,
}: {
  id: string;
  dto: UpdateServiceBillPayload;
}): Promise<ServiceBillWithSplits> {
  return unwrap(
    apiClient.patch<ApiSuccessResponse<ServiceBillWithSplits>>(
      `${SERVICE_BILLS_BASE_PATH}/${id}`,
      dto,
    ),
  );
}

function splitServiceBill(id: string): Promise<ServiceBillWithSplits> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<ServiceBillWithSplits>>(
      `${SERVICE_BILLS_BASE_PATH}/${id}/split`,
    ),
  );
}

function notifyServiceBill(id: string): Promise<ServiceBillWithSplits> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<ServiceBillWithSplits>>(
      `${SERVICE_BILLS_BASE_PATH}/${id}/notify`,
    ),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/** Recibos de servicios de un inmueble, paginados (filtro de tipo y estado, sección 8.2/8.3/8.4). */
export function useServiceBillsByProperty(
  propertyId: string | undefined,
  filters: ServiceBillFilters = {},
) {
  return useQuery({
    queryKey: [...SERVICE_BILLS_QUERY_KEY, 'byProperty', propertyId, filters],
    queryFn: () => fetchServiceBillsByProperty({ propertyId: propertyId as string, filters }),
    enabled: Boolean(propertyId),
  });
}

/** Detalle de un recibo de servicio, con sus splits y análisis de IA. */
export function useServiceBill(id: string | undefined) {
  return useQuery({
    queryKey: [...SERVICE_BILLS_QUERY_KEY, 'detail', id],
    queryFn: () => fetchServiceBill(id as string),
    enabled: Boolean(id),
  });
}

/** Actualiza la caché del detalle de un recibo y refresca su listado por inmueble. */
function syncServiceBillCache(
  queryClient: ReturnType<typeof useQueryClient>,
  bill: ServiceBillWithSplits,
): void {
  queryClient.setQueryData([...SERVICE_BILLS_QUERY_KEY, 'detail', bill.id], bill);
  void queryClient.invalidateQueries({
    queryKey: [...SERVICE_BILLS_QUERY_KEY, 'byProperty', bill.propertyId],
  });
}

/** `POST /api/service-bills` — sube la foto y dispara el análisis de IA (sección 9.3). */
export function useCreateServiceBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createServiceBill,
    onSuccess: (bill) => syncServiceBillCache(queryClient, bill),
  });
}

/** `PATCH /api/service-bills/:id` — corrige los datos extraídos por la IA. */
export function useUpdateServiceBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateServiceBill,
    onSuccess: (bill) => syncServiceBillCache(queryClient, bill),
  });
}

/** `POST /api/service-bills/:id/split` — [landlord/staff] divide el recibo entre las unidades del inmueble. */
export function useSplitServiceBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: splitServiceBill,
    onSuccess: (bill) => syncServiceBillCache(queryClient, bill),
  });
}

/** `POST /api/service-bills/:id/notify` — [landlord/staff] notifica a cada arrendatario su parte. */
export function useNotifyServiceBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notifyServiceBill,
    onSuccess: (bill) => syncServiceBillCache(queryClient, bill),
  });
}
