import { formatDateLong, MAINTENANCE_STATUS, USER_ROLE } from '@llave/shared';
import { ArrowLeft, CheckCircle2, ImageOff, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/AlertDialog';
import LazyImage from '@/components/common/LazyImage';
import AddMaintenancePhotosDialog from '@/components/common/maintenance/AddMaintenancePhotosDialog';
import MaintenanceAiAnalysisPanel from '@/components/common/maintenance/MaintenanceAiAnalysisPanel';
import MaintenanceStatusBadge from '@/components/common/maintenance/MaintenanceStatusBadge';
import MaintenanceStatusTimeline from '@/components/common/maintenance/MaintenanceStatusTimeline';
import MaintenanceUrgencyBadge from '@/components/common/maintenance/MaintenanceUrgencyBadge';
import UpdateMaintenanceStatusDialog from '@/components/common/maintenance/UpdateMaintenanceStatusDialog';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { getApiErrorMessage } from '@/lib/api';
import { useMaintenanceRequest, useUpdateMaintenanceStatus } from '@/services/maintenance.service';
import { useProperty } from '@/services/property.service';
import { useAuthStore } from '@/stores/auth.store';

interface MaintenanceDetailViewProps {
  /** `/landlord`, `/tenant` o `/agency`, según el rol de quien esté viendo el reporte. */
  basePath: string;
}

/**
 * `/landlord/maintenance/:id`, `/tenant/maintenance/:id` y
 * `/agency/maintenance/:id` (sección 8.2/8.3/8.4, Bloque 10): galería de
 * fotos, descripción, análisis completo de la IA, timeline de estados y
 * acciones según el rol — el arrendador/staff tiene control total del
 * estado (`UpdateMaintenanceStatusDialog`), y quien reportó el daño solo
 * puede confirmarlo como resuelto.
 */
function MaintenanceDetailView({ basePath }: MaintenanceDetailViewProps): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((state) => state.user);
  const { data: request, isLoading, isError } = useMaintenanceRequest(id);
  const { data: property } = useProperty(request?.propertyId);
  const updateStatusMutation = useUpdateMaintenanceStatus();
  const [resolveError, setResolveError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando reporte de mantenimiento"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError || !request) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar este reporte de mantenimiento. Puede que no exista o no tengas acceso a
        él.
      </p>
    );
  }

  const effectiveUrgency = request.aiUrgencyAdjusted ?? request.urgencyReported;
  const isSolved = request.status === MAINTENANCE_STATUS.SOLVED;
  const isReporter = user?.id === request.reportedById;
  const isManager = user?.role !== USER_ROLE.TENANT;

  const handleMarkAsSolved = async (): Promise<void> => {
    setResolveError(null);
    try {
      await updateStatusMutation.mutateAsync({
        id: request.id,
        dto: {
          status: MAINTENANCE_STATUS.SOLVED,
          note: 'Confirmado como resuelto por quien reportó el daño',
        },
      });
      toast.success('Marcamos el reporte como resuelto.');
    } catch (error) {
      setResolveError(getApiErrorMessage(error, 'No pudimos marcar el reporte como resuelto.'));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          to={`${basePath}/maintenance`}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a mantenimiento
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">Reporte de mantenimiento</h1>
          <MaintenanceUrgencyBadge urgency={effectiveUrgency} />
          <MaintenanceStatusBadge status={request.status} />
        </div>
        {property && (
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {property.name} — {property.address}, {property.city}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          Reportado el {formatDateLong(request.createdAt)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Fotos del daño</CardTitle>
          </CardHeader>
          <CardContent>
            {request.photos.length === 0 ? (
              <div className="flex aspect-video w-full items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                <ImageOff className="size-10" aria-hidden="true" />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {request.photos.map((photo, index) => (
                  <a
                    key={photo}
                    href={photo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="aspect-square overflow-hidden rounded-md border"
                  >
                    <LazyImage
                      src={photo}
                      alt={`Foto ${index + 1} del daño`}
                      wrapperClassName="size-full"
                      className="size-full object-cover"
                    />
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Descripción del daño</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-line text-sm">{request.description}</p>
          </CardContent>
        </Card>
      </div>

      <MaintenanceAiAnalysisPanel request={request} />

      <div className="flex flex-wrap items-center gap-2">
        {!isSolved && <AddMaintenancePhotosDialog requestId={request.id} />}

        {isManager && <UpdateMaintenanceStatusDialog request={request} />}

        {!isManager && isReporter && !isSolved && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Marcar como resuelto
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Confirmas que el daño quedó resuelto?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta acción marca el reporte como resuelto y no se puede deshacer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              {resolveError && (
                <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {resolveError}
                </p>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => void handleMarkAsSolved()}
                  disabled={updateStatusMutation.isPending}
                >
                  {updateStatusMutation.isPending ? 'Guardando...' : 'Sí, marcar como resuelto'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historial de estados</CardTitle>
        </CardHeader>
        <CardContent>
          <MaintenanceStatusTimeline history={request.statusHistory} />
        </CardContent>
      </Card>
    </div>
  );
}

export default MaintenanceDetailView;
