import { formatCurrency, type AgencyAgentPerformance } from '@llave/shared';
import { Users } from 'lucide-react';
import EmptyState from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

interface AgencyAgentsSectionProps {
  agents: AgencyAgentPerformance[] | undefined;
  isLoading: boolean;
  /** El AGENT solo ve su propia fila (scope reducido en el backend); ajusta el título de la sección. */
  isAgencyAdmin: boolean;
}

/**
 * Sección "Agentes" del dashboard de inmobiliaria (sección 8.4): inmuebles
 * asignados, contratos activos, ingresos del mes y mora por agente. Para un
 * AGENT el backend devuelve únicamente su propia fila, así que la sección
 * nunca queda vacía salvo que la agencia no tenga ningún agente activo aún.
 */
function AgencyAgentsSection({
  agents,
  isLoading,
  isAgencyAdmin,
}: AgencyAgentsSectionProps): JSX.Element {
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
        {isAgencyAdmin ? 'Agentes' : 'Tu rendimiento'}
      </h2>
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : agents && agents.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <Card key={agent.agentId}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{agent.name}</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Inmuebles</p>
                  <p className="font-semibold">{agent.assignedProperties}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Contratos activos</p>
                  <p className="font-semibold">{agent.activeContracts}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Ingresos del mes</p>
                  <p className="font-semibold text-emerald-700">
                    {formatCurrency(agent.monthIncome)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Mora</p>
                  <p className="font-semibold text-destructive">
                    {formatCurrency(agent.overdueAmount)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8">
            <EmptyState
              icon={<Users className="size-6" aria-hidden="true" />}
              title="Todavía no hay agentes"
              description="Invita agentes desde la sección Agentes para ver su rendimiento aquí."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default AgencyAgentsSection;
