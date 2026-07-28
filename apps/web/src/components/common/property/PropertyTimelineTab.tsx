import { formatRelativeTime } from '@llave/shared';
import {
  Banknote,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  ClipboardX,
  FileSignature,
  FileText,
  History,
  ImageMinus,
  ImagePlus,
  Layers,
  Minus,
  PackageMinus,
  PackagePlus,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Send,
  Split,
  Star,
  TrendingUp,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import Pagination from '@/components/common/Pagination';
import EmptyState from '@/components/common/EmptyState';
import { usePropertyTimeline } from '@/services/property.service';

const TIMELINE_PAGE_SIZE = 10;

/**
 * Icono por tipo de `TimelineEvent.type` (sección 5). Cubre los eventos de
 * inmueble (Bloque 4), contrato/IPC (Bloque 5/11), inventario (Bloque 6),
 * pagos (Bloque 7), servicios públicos (Bloque 9), mantenimiento (Bloque 10)
 * y reseñas (Bloque 12) — ver `apps/api/src/common/constants/*.constants.ts`
 * para la lista completa de tipos que emite el backend.
 */
const EVENT_ICONS: Record<string, ReactNode> = {
  // Inmueble.
  PROPERTY_CREATED: <Plus className="size-4" aria-hidden="true" />,
  PROPERTY_UPDATED: <Pencil className="size-4" aria-hidden="true" />,
  PROPERTY_STATUS_CHANGED: <History className="size-4" aria-hidden="true" />,
  PROPERTY_PHOTOS_ADDED: <ImagePlus className="size-4" aria-hidden="true" />,
  PROPERTY_PHOTO_REMOVED: <ImageMinus className="size-4" aria-hidden="true" />,
  // Contrato.
  CONTRACT_CREATED: <FileText className="size-4" aria-hidden="true" />,
  CONTRACT_UPDATED: <Pencil className="size-4" aria-hidden="true" />,
  CONTRACT_SENT: <Send className="size-4" aria-hidden="true" />,
  CONTRACT_SIGNED_BY_TENANT: <FileSignature className="size-4" aria-hidden="true" />,
  CONTRACT_SIGNED_BY_LANDLORD: <FileSignature className="size-4" aria-hidden="true" />,
  CONTRACT_ACTIVATED: <CheckCircle2 className="size-4" aria-hidden="true" />,
  CONTRACT_PDF_GENERATED: <FileText className="size-4" aria-hidden="true" />,
  CONTRACT_RENEWED: <RefreshCw className="size-4" aria-hidden="true" />,
  CONTRACT_EXPIRING_SOON: <History className="size-4" aria-hidden="true" />,
  CONTRACT_EXPIRED: <XCircle className="size-4" aria-hidden="true" />,
  CONTRACT_TERMINATED: <XCircle className="size-4" aria-hidden="true" />,
  SERVICE_UNIT_ADDED: <Layers className="size-4" aria-hidden="true" />,
  SERVICE_UNIT_REMOVED: <Minus className="size-4" aria-hidden="true" />,
  // IPC (Bloque 11).
  IPC_RENEWAL_UPCOMING: <TrendingUp className="size-4" aria-hidden="true" />,
  // Inventario (Bloque 6).
  INVENTORY_CREATED: <ClipboardList className="size-4" aria-hidden="true" />,
  INVENTORY_ITEM_ADDED: <PackagePlus className="size-4" aria-hidden="true" />,
  INVENTORY_ITEM_UPDATED: <Pencil className="size-4" aria-hidden="true" />,
  INVENTORY_ITEM_REMOVED: <PackageMinus className="size-4" aria-hidden="true" />,
  INVENTORY_SIGNED_BY_TENANT: <ClipboardCheck className="size-4" aria-hidden="true" />,
  INVENTORY_SIGNED_BY_LANDLORD: <ClipboardCheck className="size-4" aria-hidden="true" />,
  INVENTORY_CLOSED: <ClipboardX className="size-4" aria-hidden="true" />,
  INVENTORY_DEPRECIATION_CALCULATED: <TrendingUp className="size-4" aria-hidden="true" />,
  // Pagos (Bloque 7).
  PAYMENT_GENERATED: <Banknote className="size-4" aria-hidden="true" />,
  PAYMENT_CONFIRMED: <CheckCircle2 className="size-4" aria-hidden="true" />,
  PAYMENT_REJECTED: <XCircle className="size-4" aria-hidden="true" />,
  // Servicios públicos con OCR (Bloque 9).
  SERVICE_BILL_UPLOADED: <Receipt className="size-4" aria-hidden="true" />,
  SERVICE_BILL_UPDATED: <Pencil className="size-4" aria-hidden="true" />,
  SERVICE_BILL_SPLIT: <Split className="size-4" aria-hidden="true" />,
  SERVICE_BILL_NOTIFIED: <Send className="size-4" aria-hidden="true" />,
  // Mantenimiento (Bloque 10).
  MAINTENANCE_REPORTED: <Wrench className="size-4" aria-hidden="true" />,
  MAINTENANCE_STATUS_UPDATED: <History className="size-4" aria-hidden="true" />,
  MAINTENANCE_PHOTOS_ADDED: <ImagePlus className="size-4" aria-hidden="true" />,
  // Reseñas (Bloque 12).
  TENANT_REVIEWED: <Star className="size-4" aria-hidden="true" />,
};

function getEventIcon(type: string): ReactNode {
  return EVENT_ICONS[type] ?? <Camera className="size-4" aria-hidden="true" />;
}

interface PropertyTimelineTabProps {
  propertyId: string;
}

/** Tab "Línea de tiempo" del detalle del inmueble (`GET /:id/timeline`, paginado desc). */
function PropertyTimelineTab({ propertyId }: PropertyTimelineTabProps): JSX.Element {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = usePropertyTimeline(propertyId, {
    page,
    limit: TIMELINE_PAGE_SIZE,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div
          role="status"
          aria-label="Cargando línea de tiempo"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar la línea de tiempo de este inmueble.
      </p>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <EmptyState
        icon={<History className="size-6" aria-hidden="true" />}
        title="Todavía no hay eventos"
        description="Aquí verás el historial de cambios de este inmueble a medida que ocurran."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {data.items.map((event) => (
          <li key={event.id} className="flex gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              {getEventIcon(event.type)}
            </span>
            <div className="flex flex-col">
              <p className="text-sm font-medium">{event.title}</p>
              {event.description && (
                <p className="text-sm text-muted-foreground">{event.description}</p>
              )}
              <time dateTime={event.occurredAt} className="text-xs text-muted-foreground">
                {formatRelativeTime(event.occurredAt)}
              </time>
            </div>
          </li>
        ))}
      </ol>
      <Pagination
        page={data.page}
        limit={data.limit}
        total={data.total}
        itemsLabel={data.total === 1 ? 'evento' : 'eventos'}
        onPageChange={setPage}
      />
    </div>
  );
}

export default PropertyTimelineTab;
