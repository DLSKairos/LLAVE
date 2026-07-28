import { formatCurrency, type AgencyAgentPerformance } from '@llave/shared';
import { Users } from 'lucide-react';
import ReportCsvButton from '@/components/agency/reports/ReportCsvButton';
import EmptyState from '@/components/common/EmptyState';
import QueryErrorState from '@/components/common/QueryErrorState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';

interface AgentsReportCardProps {
  agents: AgencyAgentPerformance[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** Card "Rendimiento por agente" del reporte consolidado (sección 8.4). */
function AgentsReportCard({
  agents,
  isLoading,
  isError,
  onRetry,
}: AgentsReportCardProps): JSX.Element {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Rendimiento por agente</CardTitle>
          <p className="text-sm text-muted-foreground">
            Inmuebles a cargo, contratos, ingresos y mora.
          </p>
        </div>
        <ReportCsvButton reportKey="agents" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-10 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : isError ? (
          <QueryErrorState message="No pudimos cargar el reporte de agentes." onRetry={onRetry} />
        ) : agents && agents.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agente</TableHead>
                <TableHead className="text-right">Inmuebles</TableHead>
                <TableHead className="text-right">Contratos activos</TableHead>
                <TableHead className="text-right">Ingresos del mes</TableHead>
                <TableHead className="text-right">Mora</TableHead>
                <TableHead className="text-right">Mantenimiento abierto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.agentId}>
                  <TableCell className="font-medium">{agent.name}</TableCell>
                  <TableCell className="text-right">{agent.assignedProperties}</TableCell>
                  <TableCell className="text-right">{agent.activeContracts}</TableCell>
                  <TableCell className="text-right text-emerald-700">
                    {formatCurrency(agent.monthIncome)}
                  </TableCell>
                  <TableCell className="text-right text-destructive">
                    {formatCurrency(agent.overdueAmount)}
                  </TableCell>
                  <TableCell className="text-right">{agent.openMaintenance}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            icon={<Users className="size-6" aria-hidden="true" />}
            title="Todavía no hay agentes"
            description="Invita agentes desde la sección Agentes para ver su rendimiento aquí."
          />
        )}
      </CardContent>
    </Card>
  );
}

export default AgentsReportCard;
