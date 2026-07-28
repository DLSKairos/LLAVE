import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import TenantReviewsProfile from '@/components/common/review/TenantReviewsProfile';
import { useUser } from '@/services/user.service';

interface TenantProfileDetailViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el perfil. */
  basePath: string;
}

/**
 * `/landlord/tenants/:tenantId` y `/agency/tenants/:tenantId` (sección
 * 8.2/8.4, Bloque 12): nombre/correo del arrendatario más su perfil de
 * calificaciones completo, accesible desde "Ver calificaciones del
 * arrendatario" en `ContractDetailView`.
 */
function TenantProfileDetailView({ basePath }: TenantProfileDetailViewProps): JSX.Element {
  const { tenantId } = useParams<{ tenantId: string }>();
  const { data: tenant, isLoading, isError } = useUser(tenantId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando arrendatario"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError || !tenant || !tenantId) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar este arrendatario. Puede que no exista o no tengas acceso a él.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          to={`${basePath}/contracts`}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a contratos
        </Link>
        <h1 className="text-xl font-semibold">{tenant.name}</h1>
        <p className="text-sm text-muted-foreground">{tenant.email}</p>
      </div>

      <TenantReviewsProfile tenantId={tenantId} tenantName={tenant.name} perspective="other" />
    </div>
  );
}

export default TenantProfileDetailView;
