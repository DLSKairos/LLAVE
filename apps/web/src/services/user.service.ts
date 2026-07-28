import type { ApiSuccessResponse, UpdateProfileInput, UserPublic } from '@llave/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

const USERS_BASE_PATH = '/api/users';

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

export interface PaginatedUsers {
  items: UserPublic[];
  total: number;
  page: number;
  limit: number;
}

/** Payload de `POST /api/users/invite-tenant` (refleja `InviteTenantDto`). */
export interface InviteTenantInput {
  email: string;
  name?: string;
  phone?: string;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function fetchAgencyUsers(params: { page?: number; limit?: number }): Promise<PaginatedUsers> {
  return unwrap(apiClient.get<ApiSuccessResponse<PaginatedUsers>>(USERS_BASE_PATH, { params }));
}

function fetchUser(id: string): Promise<UserPublic> {
  return unwrap(apiClient.get<ApiSuccessResponse<UserPublic>>(`${USERS_BASE_PATH}/${id}`));
}

function updateUser({
  id,
  dto,
}: {
  id: string;
  dto: Partial<UpdateProfileInput>;
}): Promise<UserPublic> {
  return unwrap(apiClient.patch<ApiSuccessResponse<UserPublic>>(`${USERS_BASE_PATH}/${id}`, dto));
}

function deactivateUser(id: string): Promise<UserPublic> {
  return unwrap(apiClient.delete<ApiSuccessResponse<UserPublic>>(`${USERS_BASE_PATH}/${id}`));
}

function inviteTenant(dto: InviteTenantInput): Promise<UserPublic> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<UserPublic>>(`${USERS_BASE_PATH}/invite-tenant`, dto),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

/** [AGENCY_ADMIN] Lista paginada de los usuarios de la propia agencia. */
export function useAgencyUsers(params: { page?: number; limit?: number } = {}) {
  return useQuery({
    queryKey: ['users', 'agency', params],
    queryFn: () => fetchAgencyUsers(params),
  });
}

/**
 * Detalle público de un usuario (arrendatario, arrendador o staff de
 * agencia). Usado para mostrar el nombre/correo del arrendatario en la
 * lista y el detalle de contratos, que solo traen los ids de las partes.
 */
export function useUser(id: string | undefined) {
  return useQuery({
    queryKey: ['users', id],
    queryFn: () => fetchUser(id as string),
    enabled: Boolean(id),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useDeactivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deactivateUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

/** [LANDLORD, AGENT, AGENCY_ADMIN] Invita a un arrendatario por correo. */
export function useInviteTenant() {
  return useMutation({
    mutationFn: inviteTenant,
  });
}
