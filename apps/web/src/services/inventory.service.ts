import type {
  ApiSuccessResponse,
  CreateInventoryItemPayload,
  CreateInventoryPayload,
  DepreciationCalculationResult,
  InventoryItem,
  InventoryWithItems,
  SignInventoryPayload,
  UpdateInventoryItemPayload,
} from '@llave/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

const INVENTORY_BASE_PATH = '/api/inventory';
const INVENTORY_QUERY_KEY = ['inventory'] as const;

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

function buildInventoryItemFormData(
  dto: CreateInventoryItemPayload | UpdateInventoryItemPayload,
  photo?: File,
): FormData {
  const formData = new FormData();
  if (dto.name !== undefined) formData.append('name', dto.name);
  if (dto.description !== undefined) formData.append('description', dto.description);
  if (dto.condition !== undefined) formData.append('condition', dto.condition);
  if (dto.replacementValue !== undefined)
    formData.append('replacementValue', String(dto.replacementValue));
  if (photo) formData.append('photo', photo);
  return formData;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function createInventory(dto: CreateInventoryPayload): Promise<InventoryWithItems> {
  return unwrap(apiClient.post<ApiSuccessResponse<InventoryWithItems>>(INVENTORY_BASE_PATH, dto));
}

function fetchInventoriesByContract(contractId: string): Promise<InventoryWithItems[]> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<InventoryWithItems[]>>(
      `${INVENTORY_BASE_PATH}/contract/${contractId}`,
    ),
  );
}

function fetchInventory(id: string): Promise<InventoryWithItems> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<InventoryWithItems>>(`${INVENTORY_BASE_PATH}/${id}`),
  );
}

function addInventoryItem({
  id,
  dto,
  photo,
}: {
  id: string;
  dto: CreateInventoryItemPayload;
  photo?: File;
}): Promise<InventoryItem> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<InventoryItem>>(
      `${INVENTORY_BASE_PATH}/${id}/items`,
      buildInventoryItemFormData(dto, photo),
      { headers: { 'Content-Type': 'multipart/form-data' } },
    ),
  );
}

function updateInventoryItem({
  id,
  itemId,
  dto,
  photo,
}: {
  id: string;
  itemId: string;
  dto: UpdateInventoryItemPayload;
  photo?: File;
}): Promise<InventoryItem> {
  return unwrap(
    apiClient.patch<ApiSuccessResponse<InventoryItem>>(
      `${INVENTORY_BASE_PATH}/${id}/items/${itemId}`,
      buildInventoryItemFormData(dto, photo),
      { headers: { 'Content-Type': 'multipart/form-data' } },
    ),
  );
}

function removeInventoryItem({
  id,
  itemId,
}: {
  id: string;
  itemId: string;
}): Promise<{ deleted: true }> {
  return unwrap(
    apiClient.delete<ApiSuccessResponse<{ deleted: true }>>(
      `${INVENTORY_BASE_PATH}/${id}/items/${itemId}`,
    ),
  );
}

function signInventory({
  id,
  dto,
}: {
  id: string;
  dto: SignInventoryPayload;
}): Promise<InventoryWithItems> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<InventoryWithItems>>(
      `${INVENTORY_BASE_PATH}/${id}/sign`,
      dto,
    ),
  );
}

function calculateDepreciation(id: string): Promise<DepreciationCalculationResult> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<DepreciationCalculationResult>>(
      `${INVENTORY_BASE_PATH}/${id}/calculate-depreciation`,
    ),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/** Actas de inventario (entrega y devolución) de un contrato. */
export function useInventoriesByContract(contractId: string | undefined) {
  return useQuery({
    queryKey: [...INVENTORY_QUERY_KEY, 'byContract', contractId],
    queryFn: () => fetchInventoriesByContract(contractId as string),
    enabled: Boolean(contractId),
  });
}

/** Detalle de un acta de inventario con sus ítems. */
export function useInventory(id: string | undefined) {
  return useQuery({
    queryKey: [...INVENTORY_QUERY_KEY, 'detail', id],
    queryFn: () => fetchInventory(id as string),
    enabled: Boolean(id),
  });
}

/**
 * Refresca la caché tras cualquier mutación sobre un acta: su detalle y
 * todas las listas por contrato (no siempre se conoce el `contractId` desde
 * el punto de la mutación, así que se invalidan todas las listas en vez de
 * calcular la exacta).
 */
function invalidateInventoryQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  inventoryId?: string,
): void {
  if (inventoryId) {
    void queryClient.invalidateQueries({
      queryKey: [...INVENTORY_QUERY_KEY, 'detail', inventoryId],
    });
  }
  void queryClient.invalidateQueries({ queryKey: [...INVENTORY_QUERY_KEY, 'byContract'] });
}

export function useCreateInventory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createInventory,
    onSuccess: (inventory) => {
      queryClient.setQueryData([...INVENTORY_QUERY_KEY, 'detail', inventory.id], inventory);
      void queryClient.invalidateQueries({
        queryKey: [...INVENTORY_QUERY_KEY, 'byContract', inventory.contractId],
      });
    },
  });
}

export function useAddInventoryItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addInventoryItem,
    onSuccess: (_item, variables) => invalidateInventoryQueries(queryClient, variables.id),
  });
}

export function useUpdateInventoryItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateInventoryItem,
    onSuccess: (_item, variables) => invalidateInventoryQueries(queryClient, variables.id),
  });
}

export function useRemoveInventoryItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeInventoryItem,
    onSuccess: (_result, variables) => invalidateInventoryQueries(queryClient, variables.id),
  });
}

export function useSignInventory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: signInventory,
    onSuccess: (inventory) => {
      queryClient.setQueryData([...INVENTORY_QUERY_KEY, 'detail', inventory.id], inventory);
      void queryClient.invalidateQueries({
        queryKey: [...INVENTORY_QUERY_KEY, 'byContract', inventory.contractId],
      });
    },
  });
}

export function useCalculateDepreciation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: calculateDepreciation,
    onSuccess: (result) => {
      // Los valores depreciados quedan persistidos en los ítems del acta
      // DELIVERY, no en la RETURN sobre la que se llamó el endpoint.
      invalidateInventoryQueries(queryClient, result.deliveryInventoryId);
      invalidateInventoryQueries(queryClient, result.returnInventoryId);
    },
  });
}
