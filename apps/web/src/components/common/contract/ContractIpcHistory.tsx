import { formatCurrency, formatDateLong } from '@llave/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { useContractIpcHistory } from '@/services/contract.service';

interface ContractIpcHistoryProps {
  contractId: string;
}

/**
 * "Historial de reajustes (IPC)" (Bloque 11): solo visible si el contrato
 * tiene registros de `IpcRecord` — en la práctica, si nació de una
 * renovación que ajustó el canon por IPC (ver `ContractsService.renew`).
 * Se usa tanto en el detalle del arrendador/agencia como en la vista del
 * arrendatario (solo lectura en ambos casos, no hay acciones sobre esta
 * tabla).
 */
function ContractIpcHistory({ contractId }: ContractIpcHistoryProps): JSX.Element | null {
  const { data: history, isLoading } = useContractIpcHistory(contractId);

  if (isLoading || !history || history.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de reajustes (IPC)</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Año</TableHead>
              <TableHead>% aplicado</TableHead>
              <TableHead>Canon anterior</TableHead>
              <TableHead>Canon nuevo</TableHead>
              <TableHead>Fecha</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.map((record) => (
              <TableRow key={record.id}>
                <TableCell>{record.year}</TableCell>
                <TableCell>{record.percentage.toFixed(2)}%</TableCell>
                <TableCell>{formatCurrency(record.previousCanon)}</TableCell>
                <TableCell className="font-medium">{formatCurrency(record.newCanon)}</TableCell>
                <TableCell>{formatDateLong(record.appliedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default ContractIpcHistory;
