import { formatCurrency, type AgencyIncomeReport } from '@llave/shared';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ReportCsvButton from '@/components/agency/reports/ReportCsvButton';
import QueryErrorState from '@/components/common/QueryErrorState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { formatCompactCurrency } from '@/lib/utils';

/** Paleta consistente con el resto de la app: verde pagado, ámbar pendiente, rojo mora. */
const PAID_COLOR = '#10b981';
const PENDING_COLOR = '#f59e0b';
const OVERDUE_COLOR = '#ef4444';

/** Etiqueta corta de un período `YYYY-MM` para el eje X, p.ej. "jul. 26". */
function formatShortPeriod(period: string): string {
  const [year, month] = period.split('-').map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month)) return period;

  const date = new Date(Date.UTC(year, month - 1, 1));
  const label = new Intl.DateTimeFormat('es-CO', { month: 'short', timeZone: 'UTC' }).format(date);
  return `${label} ${String(year).slice(-2)}`;
}

interface IncomeReportCardProps {
  report: AgencyIncomeReport | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}

/** Card "Ingresos por período" del reporte consolidado (sección 8.4): serie mensual pagado/pendiente/mora. */
function IncomeReportCard({
  report,
  isLoading,
  isError,
  onRetry,
  from,
  to,
  onFromChange,
  onToChange,
}: IncomeReportCardProps): JSX.Element {
  const chartData = (report?.series ?? []).map((item) => ({
    ...item,
    label: formatShortPeriod(item.period),
  }));

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Ingresos por período</CardTitle>
          <p className="text-sm text-muted-foreground">Pagado, pendiente y en mora, mes a mes.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <label
              className="text-xs font-medium text-muted-foreground"
              htmlFor="income-report-from"
            >
              Desde
            </label>
            <input
              id="income-report-from"
              type="month"
              value={from}
              max={to}
              onChange={(event) => onFromChange(event.target.value)}
              className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground" htmlFor="income-report-to">
              Hasta
            </label>
            <input
              id="income-report-to"
              type="month"
              value={to}
              min={from}
              onChange={(event) => onToChange(event.target.value)}
              className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
            />
          </div>
          <ReportCsvButton reportKey="income" params={{ from, to }} />
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-72 animate-pulse rounded-md bg-muted" />
        ) : isError ? (
          <QueryErrorState message="No pudimos cargar el reporte de ingresos." onRetry={onRetry} />
        ) : chartData.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No hay pagos registrados en el rango seleccionado.
          </p>
        ) : (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={formatCompactCurrency} tick={{ fontSize: 12 }} width={56} />
                  <Tooltip
                    formatter={(value, name) => [formatCurrency(Number(value ?? 0)), String(name)]}
                  />
                  <Legend
                    formatter={(value) =>
                      value === 'paid' ? 'Pagado' : value === 'pending' ? 'Pendiente' : 'Mora'
                    }
                  />
                  <Bar
                    dataKey="paid"
                    name="paid"
                    stackId="income"
                    fill={PAID_COLOR}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar dataKey="pending" name="pending" stackId="income" fill={PENDING_COLOR} />
                  <Bar
                    dataKey="overdue"
                    name="overdue"
                    stackId="income"
                    fill={OVERDUE_COLOR}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 border-t pt-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Total pagado</p>
                <p className="font-semibold text-emerald-700">
                  {formatCurrency(report?.totals.paid ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total pendiente</p>
                <p className="font-semibold text-amber-700">
                  {formatCurrency(report?.totals.pending ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total en mora</p>
                <p className="font-semibold text-destructive">
                  {formatCurrency(report?.totals.overdue ?? 0)}
                </p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default IncomeReportCard;
