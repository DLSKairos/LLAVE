import {
  formatCurrency,
  formatDateShort,
  formatPeriod,
  SERVICE_TYPE_LABELS,
  type ServiceBill,
} from '@llave/shared';
import { ImageOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import LazyImage from '@/components/common/LazyImage';
import ServiceBillStatusBadge from '@/components/common/service-bill/ServiceBillStatusBadge';
import ServiceTypeIcon from '@/components/common/service-bill/ServiceTypeIcon';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';

interface ServiceBillsTableProps {
  bills: ServiceBill[];
  /** `/landlord` o `/agency`, según el rol de quien vea la tabla. El detalle no existe para el arrendatario. */
  basePath: string;
}

/**
 * Tabla de recibos de servicios (sección 8.2/8.4, Bloque 9): thumbnail,
 * tipo con icono, período, monto, vencimiento y estado. Reutilizada por
 * `ServiceBillListView` y la tab "Servicios" del detalle de inmueble.
 */
function ServiceBillsTable({ bills, basePath }: ServiceBillsTableProps): JSX.Element {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead />
          <TableHead>Servicio</TableHead>
          <TableHead>Período</TableHead>
          <TableHead>Monto</TableHead>
          <TableHead>Vencimiento</TableHead>
          <TableHead>Estado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bills.map((bill) => (
          <TableRow key={bill.id}>
            <TableCell>
              <Link to={`${basePath}/service-bills/${bill.id}`} className="block">
                {bill.photoUrl ? (
                  <LazyImage
                    src={bill.photoUrl}
                    alt={`Recibo de ${SERVICE_TYPE_LABELS[bill.serviceType]}`}
                    wrapperClassName="size-10 shrink-0 rounded-md border"
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md border text-muted-foreground">
                    <ImageOff className="size-4" aria-hidden="true" />
                  </span>
                )}
              </Link>
            </TableCell>
            <TableCell>
              <Link
                to={`${basePath}/service-bills/${bill.id}`}
                className="flex items-center gap-2 font-medium hover:underline"
              >
                <ServiceTypeIcon type={bill.serviceType} />
                {SERVICE_TYPE_LABELS[bill.serviceType]}
              </Link>
            </TableCell>
            <TableCell className="capitalize">{formatPeriod(bill.billingPeriod)}</TableCell>
            <TableCell>{formatCurrency(bill.totalAmount)}</TableCell>
            <TableCell>{formatDateShort(bill.dueDate)}</TableCell>
            <TableCell>
              <ServiceBillStatusBadge status={bill.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default ServiceBillsTable;
