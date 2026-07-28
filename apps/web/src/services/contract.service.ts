import type {
  ApiSuccessResponse,
  Contract,
  ContractFilters,
  ContractWithProperty,
  CreateContractPayload,
  CreateServiceUnitPayload,
  IpcRecordItem,
  PaginatedContracts,
  RenewContractPayload,
  RenewContractResult,
  ServiceUnit,
  SignContractPayload,
  UpdateContractPayload,
} from '@llave/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

const CONTRACTS_BASE_PATH = '/api/contracts';
const CONTRACTS_QUERY_KEY = ['contracts'] as const;

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function fetchContracts(filters: ContractFilters): Promise<PaginatedContracts> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<PaginatedContracts>>(CONTRACTS_BASE_PATH, { params: filters }),
  );
}

function fetchContract(id: string): Promise<ContractWithProperty> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<ContractWithProperty>>(`${CONTRACTS_BASE_PATH}/${id}`),
  );
}

function createContract(dto: CreateContractPayload): Promise<Contract> {
  return unwrap(apiClient.post<ApiSuccessResponse<Contract>>(CONTRACTS_BASE_PATH, dto));
}

function updateContract({
  id,
  dto,
}: {
  id: string;
  dto: UpdateContractPayload;
}): Promise<Contract> {
  return unwrap(apiClient.patch<ApiSuccessResponse<Contract>>(`${CONTRACTS_BASE_PATH}/${id}`, dto));
}

function sendContract(id: string): Promise<Contract> {
  return unwrap(apiClient.post<ApiSuccessResponse<Contract>>(`${CONTRACTS_BASE_PATH}/${id}/send`));
}

function signContract({ id, dto }: { id: string; dto: SignContractPayload }): Promise<Contract> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<Contract>>(`${CONTRACTS_BASE_PATH}/${id}/sign`, dto),
  );
}

function generateContractPdf(id: string): Promise<Contract> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<Contract>>(`${CONTRACTS_BASE_PATH}/${id}/generate-pdf`),
  );
}

function fetchContractPdfUrl(id: string): Promise<{ url: string }> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<{ url: string }>>(`${CONTRACTS_BASE_PATH}/${id}/pdf`),
  );
}

function renewContract({
  id,
  dto,
}: {
  id: string;
  dto: RenewContractPayload;
}): Promise<RenewContractResult> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<RenewContractResult>>(
      `${CONTRACTS_BASE_PATH}/${id}/renew`,
      dto,
    ),
  );
}

function fetchContractIpcHistory(contractId: string): Promise<IpcRecordItem[]> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<IpcRecordItem[]>>(
      `${CONTRACTS_BASE_PATH}/${contractId}/ipc-history`,
    ),
  );
}

function terminateContract(id: string): Promise<Contract> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<Contract>>(`${CONTRACTS_BASE_PATH}/${id}/terminate`),
  );
}

function fetchServiceUnits(contractId: string): Promise<ServiceUnit[]> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<ServiceUnit[]>>(
      `${CONTRACTS_BASE_PATH}/${contractId}/service-units`,
    ),
  );
}

function addServiceUnit({
  contractId,
  dto,
}: {
  contractId: string;
  dto: CreateServiceUnitPayload;
}): Promise<ServiceUnit> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<ServiceUnit>>(
      `${CONTRACTS_BASE_PATH}/${contractId}/service-units`,
      dto,
    ),
  );
}

function removeServiceUnit({
  contractId,
  unitId,
}: {
  contractId: string;
  unitId: string;
}): Promise<{ deleted: true }> {
  return unwrap(
    apiClient.delete<ApiSuccessResponse<{ deleted: true }>>(
      `${CONTRACTS_BASE_PATH}/${contractId}/service-units/${unitId}`,
    ),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/** Lista paginada de contratos (con filtro de estado). */
export function useContracts(filters: ContractFilters) {
  return useQuery({
    queryKey: [...CONTRACTS_QUERY_KEY, 'list', filters],
    queryFn: () => fetchContracts(filters),
    placeholderData: keepPreviousData,
  });
}

/** Detalle de un contrato, con el inmueble incluido. */
export function useContract(id: string | undefined) {
  return useQuery({
    queryKey: [...CONTRACTS_QUERY_KEY, id],
    queryFn: () => fetchContract(id as string),
    enabled: Boolean(id),
  });
}

/** Actualiza la caché del detalle de un contrato y refresca los listados. */
function syncContractCache(
  queryClient: ReturnType<typeof useQueryClient>,
  contract: Contract,
): void {
  queryClient.setQueryData(
    [...CONTRACTS_QUERY_KEY, contract.id],
    (previous: ContractWithProperty | undefined) =>
      previous ? { ...previous, ...contract } : previous,
  );
  void queryClient.invalidateQueries({ queryKey: [...CONTRACTS_QUERY_KEY, 'list'] });
}

export function useCreateContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createContract,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...CONTRACTS_QUERY_KEY, 'list'] });
    },
  });
}

export function useUpdateContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateContract,
    onSuccess: (contract) => syncContractCache(queryClient, contract),
  });
}

export function useSendContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: sendContract,
    onSuccess: (contract) => syncContractCache(queryClient, contract),
  });
}

export function useSignContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: signContract,
    onSuccess: (contract) => syncContractCache(queryClient, contract),
  });
}

export function useGenerateContractPdf() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateContractPdf,
    onSuccess: (contract) => syncContractCache(queryClient, contract),
  });
}

/** `GET /:id/pdf` — se expone como mutación porque se dispara al hacer clic en "Descargar PDF". */
export function useContractPdfUrl() {
  return useMutation({
    mutationFn: fetchContractPdfUrl,
  });
}

/** `POST /:id/renew` — el body admite `{}` (IPC automático), `{ applyIpc: false }` o `{ canon }`. */
export function useRenewContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: renewContract,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...CONTRACTS_QUERY_KEY, 'list'] });
    },
  });
}

/** `GET /:id/ipc-history` — historial de reajustes de IPC de este contrato (0 o 1 registro en la práctica, ver `ContractsService.getIpcHistory`). */
export function useContractIpcHistory(contractId: string | undefined) {
  return useQuery({
    queryKey: [...CONTRACTS_QUERY_KEY, contractId, 'ipc-history'],
    queryFn: () => fetchContractIpcHistory(contractId as string),
    enabled: Boolean(contractId),
  });
}

export function useTerminateContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: terminateContract,
    onSuccess: (contract) => syncContractCache(queryClient, contract),
  });
}

// ─── Unidades de servicio (`ServiceUnit`, sección 7, Bloque 9) ─────────────

const SERVICE_UNITS_QUERY_KEY = (contractId: string | undefined) =>
  [...CONTRACTS_QUERY_KEY, contractId, 'service-units'] as const;

/** `GET /api/contracts/:id/service-units` — unidades del contrato para el modo `SHARED_PERSONS`/`INDEPENDENT`. */
export function useServiceUnits(contractId: string | undefined) {
  return useQuery({
    queryKey: SERVICE_UNITS_QUERY_KEY(contractId),
    queryFn: () => fetchServiceUnits(contractId as string),
    enabled: Boolean(contractId),
  });
}

/** `POST /api/contracts/:id/service-units` — [landlord/staff, contrato ACTIVE]. */
export function useAddServiceUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addServiceUnit,
    onSuccess: (_unit, variables) => {
      void queryClient.invalidateQueries({
        queryKey: SERVICE_UNITS_QUERY_KEY(variables.contractId),
      });
    },
  });
}

/** `DELETE /api/contracts/:id/service-units/:unitId` — [landlord/staff, contrato ACTIVE]. */
export function useRemoveServiceUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeServiceUnit,
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({
        queryKey: SERVICE_UNITS_QUERY_KEY(variables.contractId),
      });
    },
  });
}
