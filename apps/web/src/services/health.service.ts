import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

interface HealthData {
  status: string;
  timestamp: string;
}

async function fetchHealth(): Promise<HealthData> {
  const { data } = await apiClient.get<{ success: boolean; data: HealthData }>('/api/health');
  return data.data;
}

/** Verifica el estado del API. Útil para confirmar la conexión frontend-backend. */
export function useHealthQuery() {
  return useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });
}
