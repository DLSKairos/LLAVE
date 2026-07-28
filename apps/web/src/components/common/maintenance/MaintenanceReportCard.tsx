import { formatDateShort, type MaintenanceRequest } from '@llave/shared';
import { ImageOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import LazyImage from '@/components/common/LazyImage';
import MaintenancePropertyCell from '@/components/common/maintenance/MaintenancePropertyCell';
import MaintenanceStatusBadge from '@/components/common/maintenance/MaintenanceStatusBadge';
import MaintenanceUrgencyBadge from '@/components/common/maintenance/MaintenanceUrgencyBadge';
import { Card, CardContent } from '@/components/ui/Card';

const DESCRIPTION_MAX_LENGTH = 120;

function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}...` : text;
}

interface MaintenanceReportCardProps {
  request: MaintenanceRequest;
  /** `/landlord`, `/tenant` o `/agency`, según el rol de quien vea la card. */
  basePath: string;
  /** Muestra el nombre del inmueble (listas que mezclan varios inmuebles, sección 8.2/8.4). */
  showProperty?: boolean;
}

/**
 * Card de un reporte de mantenimiento en la lista (sección 8.2/8.3, Bloque
 * 10): thumbnail, descripción truncada, urgencia "efectiva"
 * (`aiUrgencyAdjusted ?? urgencyReported`), estado y fecha.
 */
function MaintenanceReportCard({
  request,
  basePath,
  showProperty = false,
}: MaintenanceReportCardProps): JSX.Element {
  const effectiveUrgency = request.aiUrgencyAdjusted ?? request.urgencyReported;
  const thumbnail = request.photos[0];

  return (
    <Link to={`${basePath}/maintenance/${request.id}`} className="block">
      <Card className="transition-colors hover:border-primary/50">
        <CardContent className="flex gap-4 p-4">
          {thumbnail ? (
            <LazyImage
              src={thumbnail}
              alt="Foto del daño reportado"
              wrapperClassName="size-20 shrink-0 rounded-md border"
              className="size-full object-cover"
            />
          ) : (
            <span className="flex size-20 shrink-0 items-center justify-center rounded-md border text-muted-foreground">
              <ImageOff className="size-6" aria-hidden="true" />
            </span>
          )}

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <MaintenanceUrgencyBadge urgency={effectiveUrgency} />
              <MaintenanceStatusBadge status={request.status} />
            </div>
            <p className="line-clamp-2 text-sm text-foreground">
              {truncate(request.description, DESCRIPTION_MAX_LENGTH)}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {showProperty && (
                <>
                  <MaintenancePropertyCell propertyId={request.propertyId} />
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{formatDateShort(request.createdAt)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default MaintenanceReportCard;
