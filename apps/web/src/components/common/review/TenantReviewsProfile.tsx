import { formatDateLong } from '@llave/shared';
import { Share2, ShieldCheck, Star } from 'lucide-react';
import { toast } from 'sonner';
import StarRating from '@/components/common/StarRating';
import EmptyState from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { useTenantReviews } from '@/services/review.service';

interface TenantReviewsProfileProps {
  tenantId: string;
  /** Nombre del arrendatario, usado en el texto que se copia con "Compartir mi perfil". */
  tenantName: string;
  /**
   * `'own'` muestra el botón "Compartir mi perfil" y los textos en segunda
   * persona (`/tenant/profile`, sección 8.3). `'other'` (por defecto) es la
   * vista que ve un arrendador/staff de un arrendatario puntual
   * (`/landlord/tenants/:id`, `/agency/tenants/:id`).
   */
  perspective?: 'own' | 'other';
}

/**
 * Perfil de calificaciones de un arrendatario (Bloque 12, sección 8.3):
 * agregados (promedio general + promedio por dimensión) y el listado
 * completo de reseñas. Componente único reutilizado en `/tenant/profile`
 * (perspectiva propia) y en las vistas del arrendador/inmobiliaria sobre un
 * arrendatario puntual (perspectiva ajena).
 *
 * No existe una ruta pública en el backend para este perfil (solo
 * `GET /api/reviews/tenant/:tenantId`, que requiere sesión — ver
 * `ReviewsService.findByTenant`): "compartir" copia un resumen de texto al
 * portapapeles en vez de generar un link público.
 */
function TenantReviewsProfile({
  tenantId,
  tenantName,
  perspective = 'other',
}: TenantReviewsProfileProps): JSX.Element {
  const { data: profile, isLoading, isError } = useTenantReviews(tenantId);
  const isOwn = perspective === 'own';

  const handleShare = async (): Promise<void> => {
    if (!profile || profile.totalReviews === 0) return;

    const summary = [
      `${tenantName} tiene un promedio de ${(profile.averageScore ?? 0).toFixed(1)}/5`,
      `en ${profile.totalReviews} ${profile.totalReviews === 1 ? 'reseña' : 'reseñas'} como arrendatario.`,
      'Perfil verificado LLAVE — "Llave en mano, arriendo en paz."',
    ].join(' ');

    try {
      await navigator.clipboard.writeText(summary);
      toast.success('Copiado al portapapeles');
    } catch {
      toast.error('No pudimos copiar el resumen. Intenta de nuevo.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div
          role="status"
          aria-label="Cargando calificaciones"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar las calificaciones{isOwn ? '' : ' de este arrendatario'}.
      </p>
    );
  }

  if (profile.totalReviews === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <EmptyState
            icon={<Star className="size-6" aria-hidden="true" />}
            title={isOwn ? 'Aún no tienes calificaciones' : 'Aún no hay calificaciones'}
            description={
              isOwn
                ? 'Cuando termines tu primer contrato, tu arrendador podrá calificarte y aquí verás tu perfil de arrendatario verificado.'
                : 'Este arrendatario todavía no ha recibido calificaciones de contratos anteriores.'
            }
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="size-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="text-3xl font-bold leading-none">
                {(profile.averageScore ?? 0).toFixed(1)}
              </span>
              <StarRating value={profile.averageScore ?? 0} size="sm" label="Promedio general" />
              <span className="mt-1 text-xs text-muted-foreground">
                {profile.totalReviews} {profile.totalReviews === 1 ? 'reseña' : 'reseñas'} de
                arrendadores
              </span>
            </div>
          </div>

          {isOwn && (
            <Button type="button" variant="outline" onClick={() => void handleShare()}>
              <Share2 className="size-4" aria-hidden="true" />
              Compartir mi perfil
            </Button>
          )}
        </CardHeader>
        <CardContent className="grid gap-3 border-t pt-4 sm:grid-cols-3">
          <DimensionAverage label="Pagos puntuales" value={profile.averagePaymentScore} />
          <DimensionAverage label="Cuidado del inmueble" value={profile.averageCareScore} />
          <DimensionAverage label="Comunicación" value={profile.averageCommunicationScore} />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-muted-foreground">Historial de calificaciones</h2>
        <ul className="flex flex-col gap-4">
          {profile.reviews.map((review) => (
            <li key={review.id}>
              <Card>
                <CardContent className="flex flex-col gap-3 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{review.landlordName}</span>
                      <span className="text-xs text-muted-foreground">
                        {review.property.name}, {review.property.city} ·{' '}
                        {formatDateLong(review.period.startDate)} —{' '}
                        {formatDateLong(review.period.endDate)}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDateLong(review.createdAt)}
                    </span>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3">
                    <DimensionRow label="Pagos" value={review.paymentScore} />
                    <DimensionRow label="Cuidado" value={review.careScore} />
                    <DimensionRow label="Comunicación" value={review.communicationScore} />
                  </div>

                  {review.comment && (
                    <blockquote className="rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                      &ldquo;{review.comment}&rdquo;
                    </blockquote>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

interface DimensionAverageProps {
  label: string;
  value: number | null;
}

function DimensionAverage({ label, value }: DimensionAverageProps): JSX.Element {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <StarRating value={value ?? 0} size="sm" label={label} />
        <span className="text-xs font-medium">{(value ?? 0).toFixed(1)}</span>
      </div>
    </div>
  );
}

interface DimensionRowProps {
  label: string;
  value: number;
}

function DimensionRow({ label, value }: DimensionRowProps): JSX.Element {
  return (
    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
      <span>{label}</span>
      <StarRating value={value} size="sm" label={label} />
    </div>
  );
}

export default TenantReviewsProfile;
