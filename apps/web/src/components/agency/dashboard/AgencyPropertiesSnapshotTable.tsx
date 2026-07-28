import type { AgencyPropertySnapshotItem } from '@llave/shared';
import { Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import PropertyMonthPaymentBadge from '@/components/agency/dashboard/PropertyMonthPaymentBadge';
import EmptyState from '@/components/common/EmptyState';
import PropertyStatusBadge from '@/components/common/property/PropertyStatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';

interface AgencyPropertiesSnapshotTableProps {
  properties: AgencyPropertySnapshotItem[] | undefined;
  isLoading: boolean;
  /** `/agency`, para enlazar al detalle del inmueble. */
  basePath: string;
}

/** Tabla "Inmuebles" del dashboard de inmobiliaria (sección 8.4): estado, agente y pago del mes. */
function AgencyPropertiesSnapshotTable({
  properties,
  isLoading,
  basePath,
}: AgencyPropertiesSnapshotTableProps): JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Inmuebles</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-10 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : properties && properties.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Inmueble</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Agente</TableHead>
                <TableHead>Pago del mes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {properties.map((property) => (
                <TableRow key={property.id}>
                  <TableCell>
                    <Link
                      to={`${basePath}/properties/${property.id}`}
                      className="font-medium hover:underline"
                    >
                      {property.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <PropertyStatusBadge status={property.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{property.agent.name}</TableCell>
                  <TableCell>
                    <PropertyMonthPaymentBadge status={property.paymentStatus} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            icon={<Building2 className="size-6" aria-hidden="true" />}
            title="Todavía no hay inmuebles"
            description="Cuando haya inmuebles a cargo, aparecerán aquí con su estado y el pago del mes."
          />
        )}
      </CardContent>
    </Card>
  );
}

export default AgencyPropertiesSnapshotTable;
