import type {
  AcceptInvitationInput,
  ApiSuccessResponse,
  ForgotPasswordInput,
  LoginInput,
  MagicLinkRequestInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
  UserPublic,
} from '@llave/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type AuthSessionPayload, apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

const AUTH_BASE_PATH = '/api/auth';

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

// ─── Llamadas al API ────────────────────────────────────────────────────

function register(dto: RegisterInput): Promise<UserPublic> {
  return unwrap(apiClient.post<ApiSuccessResponse<UserPublic>>(`${AUTH_BASE_PATH}/register`, dto));
}

function login(dto: LoginInput): Promise<AuthSessionPayload> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<AuthSessionPayload>>(`${AUTH_BASE_PATH}/login`, dto),
  );
}

function logout(): Promise<{ loggedOut: true }> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<{ loggedOut: true }>>(`${AUTH_BASE_PATH}/logout`),
  );
}

function requestMagicLink(dto: MagicLinkRequestInput): Promise<{ sent: true }> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<{ sent: true }>>(`${AUTH_BASE_PATH}/magic-link/request`, dto),
  );
}

function verifyMagicLink(token: string): Promise<AuthSessionPayload> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<AuthSessionPayload>>(`${AUTH_BASE_PATH}/magic-link/verify`, {
      token,
    }),
  );
}

function forgotPassword(dto: ForgotPasswordInput): Promise<{ sent: true }> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<{ sent: true }>>(`${AUTH_BASE_PATH}/forgot-password`, dto),
  );
}

function resetPassword(dto: ResetPasswordInput): Promise<{ reset: true }> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<{ reset: true }>>(`${AUTH_BASE_PATH}/reset-password`, dto),
  );
}

function fetchMe(): Promise<UserPublic> {
  return unwrap(apiClient.get<ApiSuccessResponse<UserPublic>>(`${AUTH_BASE_PATH}/me`));
}

function updateMe(dto: Partial<UpdateProfileInput>): Promise<UserPublic> {
  return unwrap(apiClient.patch<ApiSuccessResponse<UserPublic>>(`${AUTH_BASE_PATH}/me`, dto));
}

function acceptInvitation(dto: AcceptInvitationInput): Promise<AuthSessionPayload> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<AuthSessionPayload>>(`${AUTH_BASE_PATH}/invite/accept`, dto),
  );
}

// ─── Hooks de React Query ───────────────────────────────────────────────

export function useRegister() {
  return useMutation({
    mutationFn: register,
  });
}

export function useLogin() {
  return useMutation({
    mutationFn: login,
    onSuccess: ({ user, accessToken }) => {
      useAuthStore.getState().setSession(user, accessToken);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      useAuthStore.getState().clearSession();
      queryClient.clear();
    },
  });
}

export function useMagicLinkRequest() {
  return useMutation({
    mutationFn: requestMagicLink,
  });
}

export function useMagicLinkVerify() {
  return useMutation({
    mutationFn: verifyMagicLink,
    onSuccess: ({ user, accessToken }) => {
      useAuthStore.getState().setSession(user, accessToken);
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: forgotPassword,
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: resetPassword,
  });
}

/** Perfil del usuario autenticado. Solo se ejecuta si ya hay una sesión activa. */
export function useMe() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: fetchMe,
    enabled: isAuthenticated,
  });
}

/** Actualiza nombre, teléfono y/o foto de perfil del usuario autenticado. */
export function useUpdateMe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMe,
    onSuccess: (user) => {
      const { accessToken } = useAuthStore.getState();
      if (accessToken) {
        useAuthStore.getState().setSession(user, accessToken);
      }
      queryClient.setQueryData(['auth', 'me'], user);
    },
  });
}

/** Acepta una invitación (arrendatario o agente) y crea la sesión de una vez. */
export function useAcceptInvitation() {
  return useMutation({
    mutationFn: acceptInvitation,
    onSuccess: ({ user, accessToken }) => {
      useAuthStore.getState().setSession(user, accessToken);
    },
  });
}
