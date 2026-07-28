import { USER_ROLE } from '@llave/shared';
import type {
  Agency,
  AgencyDashboard,
  AgencyDelinquencyItem,
  AgencyFormInput,
  AgencyIncomeReport,
  AgencyIncomeReportFilters,
  AgencyAgentPerformance,
  AgencyOccupancyReport,
  ApiSuccessResponse,
  InviteEmailInput,
  UserPublic,
} from '@llave/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

const AGENCY_BASE_PATH = '/api/agency';

async function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  const { data } = await promise;
  return data.data;
}

/** Nombre de cada reporte exportable (usados en la ruta y en el nombre del archivo descargado). */
export type AgencyReportKey = 'income' | 'occupancy' | 'delinquency' | 'agents';

const REPORT_FILE_NAMES: Record<AgencyReportKey, string> = {
  income: 'reporte-ingresos.csv',
  occupancy: 'reporte-ocupacion.csv',
  delinquency: 'reporte-mora.csv',
  agents: 'reporte-agentes.csv',
};

// ─── Llamadas al API ────────────────────────────────────────────────────

function fetchAgency(): Promise<Agency> {
  return unwrap(apiClient.get<ApiSuccessResponse<Agency>>(AGENCY_BASE_PATH));
}

function createAgency(dto: AgencyFormInput): Promise<Agency> {
  return unwrap(apiClient.post<ApiSuccessResponse<Agency>>(AGENCY_BASE_PATH, dto));
}

function updateAgency(dto: Partial<AgencyFormInput>): Promise<Agency> {
  return unwrap(apiClient.patch<ApiSuccessResponse<Agency>>(AGENCY_BASE_PATH, dto));
}

function fetchAgents(): Promise<UserPublic[]> {
  return unwrap(apiClient.get<ApiSuccessResponse<UserPublic[]>>(`${AGENCY_BASE_PATH}/agents`));
}

function inviteAgent(dto: InviteEmailInput): Promise<UserPublic> {
  return unwrap(
    apiClient.post<ApiSuccessResponse<UserPublic>>(`${AGENCY_BASE_PATH}/invite-agent`, dto),
  );
}

function updateAgentStatus({
  agentId,
  isActive,
}: {
  agentId: string;
  isActive: boolean;
}): Promise<UserPublic> {
  return unwrap(
    apiClient.patch<ApiSuccessResponse<UserPublic>>(`${AGENCY_BASE_PATH}/agents/${agentId}`, {
      isActive,
    }),
  );
}

function removeAgent(agentId: string): Promise<UserPublic> {
  return unwrap(
    apiClient.delete<ApiSuccessResponse<UserPublic>>(`${AGENCY_BASE_PATH}/agents/${agentId}`),
  );
}

function fetchAgencyDashboard(): Promise<AgencyDashboard> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<AgencyDashboard>>(`${AGENCY_BASE_PATH}/dashboard`),
  );
}

function fetchIncomeReport(filters: AgencyIncomeReportFilters): Promise<AgencyIncomeReport> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<AgencyIncomeReport>>(`${AGENCY_BASE_PATH}/reports/income`, {
      params: filters,
    }),
  );
}

function fetchOccupancyReport(): Promise<AgencyOccupancyReport> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<AgencyOccupancyReport>>(
      `${AGENCY_BASE_PATH}/reports/occupancy`,
    ),
  );
}

function fetchDelinquencyReport(): Promise<AgencyDelinquencyItem[]> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<AgencyDelinquencyItem[]>>(
      `${AGENCY_BASE_PATH}/reports/delinquency`,
    ),
  );
}

function fetchAgentsReport(): Promise<AgencyAgentPerformance[]> {
  return unwrap(
    apiClient.get<ApiSuccessResponse<AgencyAgentPerformance[]>>(
      `${AGENCY_BASE_PATH}/reports/agents`,
    ),
  );
}

/**
 * Descarga un reporte en CSV (`?format=csv`, sección 8.4). Se hace con
 * `apiClient` (no `window.open`) para que el interceptor adjunte el
 * `Authorization: Bearer` — los endpoints de reportes requieren sesión — y
 * se dispara la descarga creando un enlace temporal a partir del blob de
 * respuesta.
 */
export async function downloadReportCsv(
  reportKey: AgencyReportKey,
  params: Record<string, string | undefined> = {},
): Promise<void> {
  const response = await apiClient.get<Blob>(`${AGENCY_BASE_PATH}/reports/${reportKey}`, {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
  });

  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = REPORT_FILE_NAMES[reportKey];
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

// ─── Hooks de React Query ───────────────────────────────────────────────

const AGENCY_QUERY_KEY = ['agency'] as const;
const AGENTS_QUERY_KEY = ['agency', 'agents'] as const;

/**
 * Datos de la agencia propia. Solo se ejecuta si el usuario ya tiene una
 * agencia asociada (`agencyId`); un AGENCY_ADMIN recién registrado no la
 * tiene aún y debe pasar primero por el onboarding de creación.
 */
export function useAgency() {
  const hasAgency = useAuthStore((state) => Boolean(state.user?.agencyId));

  return useQuery({
    queryKey: AGENCY_QUERY_KEY,
    queryFn: fetchAgency,
    enabled: hasAgency,
  });
}

/** [AGENCY_ADMIN sin agencia aún] Crea la agencia y la asocia al usuario actual. */
export function useCreateAgency() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAgency,
    onSuccess: (agency) => {
      const { user, accessToken } = useAuthStore.getState();
      if (user && accessToken) {
        useAuthStore.getState().setSession({ ...user, agencyId: agency.id }, accessToken);
      }
      queryClient.setQueryData(AGENCY_QUERY_KEY, agency);
    },
  });
}

export function useUpdateAgency() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAgency,
    onSuccess: (agency) => {
      queryClient.setQueryData(AGENCY_QUERY_KEY, agency);
    },
  });
}

/**
 * [AGENCY_ADMIN] Lista de agentes de la propia agencia. El backend rechaza
 * esta llamada para un AGENT (`@Roles(AGENCY_ADMIN)`), así que el `enabled`
 * también valida el rol — no solo `agencyId` — para poder llamarse sin
 * condicionar el hook en vistas compartidas con AGENT (p.ej.
 * `/agency/properties`, que solo habilita el filtro por agente para el
 * admin).
 */
export function useAgents() {
  const canView = useAuthStore(
    (state) => state.user?.role === USER_ROLE.AGENCY_ADMIN && Boolean(state.user?.agencyId),
  );

  return useQuery({
    queryKey: AGENTS_QUERY_KEY,
    queryFn: fetchAgents,
    enabled: canView,
  });
}

export function useInviteAgent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: inviteAgent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: AGENTS_QUERY_KEY });
    },
  });
}

export function useUpdateAgentStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAgentStatus,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: AGENTS_QUERY_KEY });
    },
  });
}

export function useRemoveAgent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeAgent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: AGENTS_QUERY_KEY });
    },
  });
}

/**
 * [AGENCY_ADMIN, AGENT] Dashboard consolidado de la agencia (sección 8.4):
 * KPIs, snapshot de inmuebles, alertas críticas y rendimiento de agentes. El
 * AGENT recibe el mismo shape con el scope reducido a sus inmuebles
 * asignados (ver `AgencyService.getDashboard` en el backend).
 */
export function useAgencyDashboard() {
  const canView = useAuthStore(
    (state) =>
      (state.user?.role === USER_ROLE.AGENCY_ADMIN || state.user?.role === USER_ROLE.AGENT) &&
      Boolean(state.user?.agencyId),
  );

  return useQuery({
    queryKey: [...AGENCY_QUERY_KEY, 'dashboard'],
    queryFn: fetchAgencyDashboard,
    enabled: canView,
  });
}

/** Query key base compartida por los 4 reportes consolidados (sección 8.4, Bloque 13). */
const REPORTS_QUERY_KEY = ['agency', 'reports'] as const;

/** Los reportes consolidados son exclusivos del AGENCY_ADMIN (a diferencia del dashboard). */
function useCanViewReports(): boolean {
  return useAuthStore(
    (state) => state.user?.role === USER_ROLE.AGENCY_ADMIN && Boolean(state.user?.agencyId),
  );
}

/** [AGENCY_ADMIN] Serie mensual de ingresos/pendiente/mora entre `from` y `to` (default: últimos 6 meses). */
export function useAgencyIncomeReport(filters: AgencyIncomeReportFilters) {
  const canView = useCanViewReports();

  return useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'income', filters],
    queryFn: () => fetchIncomeReport(filters),
    enabled: canView,
  });
}

/** [AGENCY_ADMIN] Ocupación total y desglosada por ciudad/tipo. */
export function useAgencyOccupancyReport() {
  const canView = useCanViewReports();

  return useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'occupancy'],
    queryFn: fetchOccupancyReport,
    enabled: canView,
  });
}

/** [AGENCY_ADMIN] Mora por inmueble, ordenada por monto descendente. */
export function useAgencyDelinquencyReport() {
  const canView = useCanViewReports();

  return useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'delinquency'],
    queryFn: fetchDelinquencyReport,
    enabled: canView,
  });
}

/** [AGENCY_ADMIN] Rendimiento por agente. */
export function useAgencyAgentsReport() {
  const canView = useCanViewReports();

  return useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'agents'],
    queryFn: fetchAgentsReport,
    enabled: canView,
  });
}
