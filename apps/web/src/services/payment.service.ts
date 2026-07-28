import type {
  ApiSuccessResponse,
  GenerateBulkPaymentPayload,
  GenerateBulkPaymentResult,
  GeneratePaymentPayload,
  PaginatedPayments,
  Payment,
  PaymentFilters,
  PaymentReceiptResult,
  PaymentWithContract,
  PayPaymentPayload,
  PayPaymentResult,
} from '@llave/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

const PAYMENTS_BASE_PATH = '/api/payments';
const PAYMENTS_QUERY_KEY = ['payments'] as const;

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function fetchPayments(filters: PaymentFilters): Promise<PaginatedPayments> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaginatedPayments>>(PAYMENTS_BASE_PATH, { params: filters }),
  );
}

function fetchPayment(id: string): Promise<PaymentWithContract> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaymentWithContract>>(`${PAYMENTS_BASE_PATH}/${id}`),
  );
}

function generatePayment(dto: GeneratePaymentPayload): Promise<Payment> {
  return unwrap(apiClient.post<ApiSuccessResponse<Payment>>(`${PAYMENTS_BASE_PATH}/generate`, dto));
}

function generateBulkPayments(dto: GenerateBulkPaymentPayload): Promise<GenerateBulkPaymentResult> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<GenerateBulkPaymentResult>>(
      `${PAYMENTS_BASE_PATH}/generate-bulk`,
      dto,
    ),
  );
}

function payPayment({
  id,
  dto,
}: {
  id: string;
  dto: PayPaymentPayload;
}): Promise<PayPaymentResult> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<PayPaymentResult>>(`${PAYMENTS_BASE_PATH}/${id}/pay`, dto),
  );
}

function fetchPaymentReceiptUrl(id: string): Promise<PaymentReceiptResult> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaymentReceiptResult>>(`${PAYMENTS_BASE_PATH}/${id}/receipt`),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/** Lista paginada de pagos (por rol), con filtros de contrato, estado y período. */
export function usePayments(filters: PaymentFilters) {
  return useQuery({
    queryKey: [...PAYMENTS_QUERY_KEY, 'list', filters],
    queryFn: () => fetchPayments(filters),
    placeholderData: keepPreviousData,
  });
}

/**
 * Forma mínima del objeto `Query` que necesita `refetchInterval` para
 * decidir si sigue haciendo polling (sección 9.1: cada 3 segundos mientras
 * se espera la confirmación del webhook de ePayco). Se tipa explícitamente
 * en lugar de importar el tipo `Query` de TanStack Query para no acoplar el
 * servicio a su forma interna — solo se necesita `state.data`.
 */
export interface PaymentPollingQuery {
  state: { data: PaymentWithContract | undefined };
}

export type PaymentRefetchInterval =
  number | false | ((query: PaymentPollingQuery) => number | false);

/**
 * Detalle de un pago, con el contrato y el inmueble incluidos. Acepta un
 * `refetchInterval` opcional para el polling de confirmación de pago
 * (sección 9.1, paso 9) — quien lo use decide la condición exacta (p.ej.
 * "mientras esté PENDING y haya un checkout iniciado").
 */
export function usePayment(
  id: string | undefined,
  options: { refetchInterval?: PaymentRefetchInterval } = {},
) {
  return useQuery({
    queryKey: [...PAYMENTS_QUERY_KEY, id],
    queryFn: () => fetchPayment(id as string),
    enabled: Boolean(id),
    refetchInterval: options.refetchInterval,
  });
}

/** `POST /api/payments/generate` — [LANDLORD, AGENCY_ADMIN, AGENT] cobro mensual manual. */
export function useGeneratePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generatePayment,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...PAYMENTS_QUERY_KEY, 'list'] });
    },
  });
}

/** `POST /api/payments/generate-bulk` — [AGENCY_ADMIN] cobros masivos del período dado. */
export function useGenerateBulkPayments() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateBulkPayments,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...PAYMENTS_QUERY_KEY, 'list'] });
    },
  });
}

/** `POST /api/payments/:id/pay` — [TENANT] inicia el checkout de ePayco (sección 9.1). */
export function usePayPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: payPayment,
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: [...PAYMENTS_QUERY_KEY, variables.id] });
      void queryClient.invalidateQueries({ queryKey: [...PAYMENTS_QUERY_KEY, 'list'] });
    },
  });
}

/** `GET /api/payments/:id/receipt` — se expone como mutación porque se dispara al hacer clic en "Descargar recibo". */
export function usePaymentReceiptUrl() {
  return useMutation({
    mutationFn: fetchPaymentReceiptUrl,
  });
}
