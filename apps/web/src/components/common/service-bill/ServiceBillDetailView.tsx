import {
  formatDateLong,
  SERVICE_BILL_STATUS,
  SERVICE_TYPE_LABELS,
  formatPeriod,
} from '@llave/shared';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import LazyImage from '@/components/common/LazyImage';
import ServiceBillAnalysisPanel from '@/components/common/service-bill/ServiceBillAnalysisPanel';
import ServiceBillSplitPanel from '@/components/common/service-bill/ServiceBillSplitPanel';
import ServiceBillStatusBadge from '@/components/common/service-bill/ServiceBillStatusBadge';
import ServiceTypeIcon from '@/components/common/service-bill/ServiceTypeIcon';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useProperty } from '@/services/property.service';
import { useServiceBill } from '@/services/service-bill.service';

interface ServiceBillDetailViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el recibo. */
  basePath: string;
}

/**
 * `/landlord/service-bills/:id` y `/agency/service-bills/:id` (sección 8.2,
 * Bloque 9): foto grande, análisis de IA editable y sección de división —
 * mismos componentes reutilizados desde el flujo de creación
 * (`ServiceBillNewView` redirige aquí tras subir el recibo).
 */
function ServiceBillDetailView({ basePath }: ServiceBillDetailViewProps): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { data: bill, isLoading: isLoadingBill, isError: isBillError } = useServiceBill(id);
  const { data: property, isLoading: isLoadingProperty } = useProperty(bill?.propertyId);

  if (isLoadingBill || (bill && isLoadingProperty)) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando recibo de servicio"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isBillError || !bill || !property) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar este recibo de servicio. Puede que no exista o no tengas acceso a él.
      </p>
    );
  }

  const isNotified = bill.status === SERVICE_BILL_STATUS.NOTIFIED;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          to={`${basePath}/service-bills`}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a recibos
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ServiceTypeIcon type={bill.serviceType} className="size-5" />
          <h1 className="text-xl font-semibold">{SERVICE_TYPE_LABELS[bill.serviceType]}</h1>
          <ServiceBillStatusBadge status={bill.status} />
        </div>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          {property.name} — {property.address}, {property.city}
        </p>
        <p className="text-sm text-muted-foreground">
          Período <span className="capitalize">{formatPeriod(bill.billingPeriod)}</span> · Vence el{' '}
          {formatDateLong(bill.dueDate)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LazyImage
          src={bill.photoUrl}
          alt={`Foto del recibo de ${SERVICE_TYPE_LABELS[bill.serviceType]}`}
          wrapperClassName="w-full"
          className="w-full rounded-lg border object-cover"
        />

        <Card>
          <CardHeader>
            <CardTitle>Análisis de la IA</CardTitle>
          </CardHeader>
          <CardContent>
            <ServiceBillAnalysisPanel bill={bill} readOnly={isNotified} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>División del recibo</CardTitle>
        </CardHeader>
        <CardContent>
          <ServiceBillSplitPanel bill={bill} property={property} />
        </CardContent>
      </Card>
    </div>
  );
}

export default ServiceBillDetailView;
