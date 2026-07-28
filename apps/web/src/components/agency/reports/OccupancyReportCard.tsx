import {
  PROPERTY_TYPE_LABELS,
  type AgencyOccupancyBreakdown,
  type AgencyOccupancyReport,
} from '@llave/shared';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import ReportCsvButton from '@/components/agency/reports/ReportCsvButton';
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

/** Mismos colores que `PropertyStatusBadge` (verde disponible, azul arrendado, ámbar mantenimiento). */
const STATUS_COLORS = {
  available: '#10b981',
  rented: '#2563eb',
  maintenance: '#f59e0b',
} as const;

interface OccupancyReportCardProps {
  report: AgencyOccupancyReport | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** Card "Ocupación" del reporte consolidado (sección 8.4): donut por estado + tablas por ciudad y tipo. */
function OccupancyReportCard({
  report,
  isLoading,
  isError,
  onRetry,
}: OccupancyReportCardProps): JSX.Element {
  const totals = report?.totals;
  const pieData = totals
    ? [
        { key: 'available' as const, name: 'Disponible', value: totals.available },
        { key: 'rented' as const, name: 'Arrendado', value: totals.rented },
        { key: 'maintenance' as const, name: 'Mantenimiento', value: totals.maintenance },
      ].filter((item) => item.value > 0)
    : [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Ocupación</CardTitle>
          <p className="text-sm text-muted-foreground">
            {totals
              ? `${totals.occupancyRate}% de ocupación · ${totals.total} ${totals.total === 1 ? 'inmueble' : 'inmuebles'}`
              : 'Distribución de inmuebles por estado.'}
          </p>
        </div>
        <ReportCsvButton reportKey="occupancy" />
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {isLoading ? (
          <div className="h-56 animate-pulse rounded-md bg-muted" />
        ) : isError ? (
          <QueryErrorState message="No pudimos cargar el reporte de ocupación." onRetry={onRetry} />
        ) : pieData.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Todavía no hay inmuebles registrados.
          </p>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {pieData.map((item) => (
                    <Cell key={item.key} fill={STATUS_COLORS[item.key]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${Number(value ?? 0)}`, 'Inmuebles']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <OccupancyBreakdownTable
            title="Por ciudad"
            rows={report?.byCity}
            isLoading={isLoading}
            formatKey={(key) => key}
          />
          <OccupancyBreakdownTable
            title="Por tipo"
            rows={report?.byType}
            isLoading={isLoading}
            formatKey={(key) =>
              PROPERTY_TYPE_LABELS[key as keyof typeof PROPERTY_TYPE_LABELS] ?? key
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

interface OccupancyBreakdownTableProps {
  title: string;
  rows: AgencyOccupancyBreakdown[] | undefined;
  isLoading: boolean;
  formatKey: (key: string) => string;
}

/** Tabla compacta de ocupación agrupada por ciudad o tipo, con el total y el % de ocupación de cada grupo. */
function OccupancyBreakdownTable({
  title,
  rows,
  isLoading,
  formatKey,
}: OccupancyBreakdownTableProps): JSX.Element {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-muted-foreground">{title}</p>
      {isLoading ? (
        <div className="h-24 animate-pulse rounded-md bg-muted" />
      ) : rows && rows.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Grupo</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Ocupación</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.key}>
                <TableCell className="font-medium">{formatKey(row.key)}</TableCell>
                <TableCell className="text-right">{row.total}</TableCell>
                <TableCell className="text-right">{row.occupancyRate}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className="rounded-md border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          Sin datos.
        </p>
      )}
    </div>
  );
}

export default OccupancyReportCard;
