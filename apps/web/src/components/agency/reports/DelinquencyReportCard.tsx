import { formatCurrency, formatDateShort, type AgencyDelinquencyItem } from '@llave/shared';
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
import { CheckCircle2 } from 'lucide-react';

interface DelinquencyReportCardProps {
  items: AgencyDelinquencyItem[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** Card "Mora" del reporte consolidado (sección 8.4): tabla por inmueble ordenada por monto descendente, con totales. */
function DelinquencyReportCard({
  items,
  isLoading,
  isError,
  onRetry,
}: DelinquencyReportCardProps): JSX.Element {
  const totals = (items ?? []).reduce(
    (acc, item) => ({
      amount: acc.amount + item.overdueAmount,
      count: acc.count + item.overdueCount,
    }),
    { amount: 0, count: 0 },
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Mora por inmueble</CardTitle>
          <p className="text-sm text-muted-foreground">Ordenado de mayor a menor monto en mora.</p>
        </div>
        <ReportCsvButton reportKey="delinquency" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-10 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : isError ? (
          <QueryErrorState message="No pudimos cargar el reporte de mora." onRetry={onRetry} />
        ) : items && items.length > 0 ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Inmueble</TableHead>
                  <TableHead>Arrendatario</TableHead>
                  <TableHead className="text-right">Pagos en mora</TableHead>
                  <TableHead>En mora desde</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.propertyId}>
                    <TableCell className="font-medium">{item.propertyName}</TableCell>
                    <TableCell className="text-muted-foreground">{item.tenantName}</TableCell>
                    <TableCell className="text-right">{item.overdueCount}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateShort(item.oldestDueDate)}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-destructive">
                      {formatCurrency(item.overdueAmount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm">
              <span className="text-muted-foreground">
                Total: {totals.count} {totals.count === 1 ? 'pago' : 'pagos'} en mora
              </span>
              <span className="text-lg font-semibold text-destructive">
                {formatCurrency(totals.amount)}
              </span>
            </div>
          </>
        ) : (
          <EmptyState
            icon={<CheckCircle2 className="size-6" aria-hidden="true" />}
            title="Sin mora registrada"
            description="Ningún inmueble de tu inmobiliaria tiene pagos en mora en este momento."
          />
        )}
      </CardContent>
    </Card>
  );
}

export default DelinquencyReportCard;
