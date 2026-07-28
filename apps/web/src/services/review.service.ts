import type {
  ApiSuccessResponse,
  CreateReviewPayload,
  TenantReview,
  TenantReviewProfile,
} from '@llave/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { apiClient } from '@/lib/api';

const REVIEWS_BASE_PATH = '/api/reviews';
const REVIEWS_QUERY_KEY = ['reviews'] as const;

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function createReview(dto: CreateReviewPayload): Promise<TenantReview> {
  return unwrap(apiClient.post<ApiSuccessResponse<TenantReview>>(REVIEWS_BASE_PATH, dto));
}

function fetchTenantReviewProfile(tenantId: string): Promise<TenantReviewProfile> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<TenantReviewProfile>>(
      `${REVIEWS_BASE_PATH}/tenant/${tenantId}`,
    ),
  );
}

/**
 * `GET /api/reviews/contract/:contractId` responde 404 cuando el contrato
 * todavía no tiene reseña (ver `ReviewsService.findByContract`) — un estado
 * completamente normal para un contrato recién terminado, no un error. Se
 * traduce a `null` en vez de propagar la excepción para que
 * `useContractReview` pueda usarse directamente para decidir si se muestra
 * el formulario de calificación o la reseña ya existente.
 */
async function fetchContractReview(contractId: string): Promise<TenantReview | null> {
  try {
    return await unwrap(
      apiClient.get<ApiSuccessResponse<TenantReview>>(
        `${REVIEWS_BASE_PATH}/contract/${contractId}`,
      ),
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/**
 * Perfil de calificaciones de un arrendatario ("perfil verificado", sección
 * 8.3) — usado tanto en `/tenant/profile` (el propio arrendatario) como en
 * `/landlord/tenants/:tenantId` y `/agency/tenants/:tenantId`.
 */
export function useTenantReviews(tenantId: string | undefined) {
  return useQuery({
    queryKey: [...REVIEWS_QUERY_KEY, 'tenant', tenantId],
    queryFn: () => fetchTenantReviewProfile(tenantId as string),
    enabled: Boolean(tenantId),
  });
}

/** Reseña de un contrato puntual, o `null` si todavía no se ha calificado (ver `ReviewContractDialog`). */
export function useContractReview(contractId: string | undefined) {
  return useQuery({
    queryKey: [...REVIEWS_QUERY_KEY, 'contract', contractId],
    queryFn: () => fetchContractReview(contractId as string),
    enabled: Boolean(contractId),
  });
}

/**
 * `POST /api/reviews` — [LANDLORD, AGENCY_ADMIN, AGENT] califica al
 * arrendatario de un contrato `TERMINATED`/`EXPIRED`. Actualiza directamente
 * la caché de `useContractReview` (evita un segundo round-trip) y refresca
 * el perfil agregado del arrendatario calificado.
 */
export function useCreateReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createReview,
    onSuccess: (review) => {
      queryClient.setQueryData<TenantReview | null>(
        [...REVIEWS_QUERY_KEY, 'contract', review.contractId],
        review,
      );
      void queryClient.invalidateQueries({
        queryKey: [...REVIEWS_QUERY_KEY, 'tenant', review.tenantId],
      });
    },
  });
}
