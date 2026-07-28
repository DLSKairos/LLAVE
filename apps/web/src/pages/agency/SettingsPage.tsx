import { USER_ROLE } from '@llave/shared';
import AgencyForm from '@/components/agency/AgencyForm';
import DashboardLayout from '@/components/common/DashboardLayout';
import ProfileForm from '@/components/common/ProfileForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAgency } from '@/services/agency.service';
import { useAuthStore } from '@/stores/auth.store';

function SettingsPage(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const isAgencyAdmin = user?.role === USER_ROLE.AGENCY_ADMIN;
  const hasAgency = Boolean(user?.agencyId);
  const { data: agency, isLoading: isLoadingAgency } = useAgency();

  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-xl font-semibold">Configuración</h1>
          <p className="text-sm text-muted-foreground">
            Administra tu perfil{isAgencyAdmin ? ' y los datos de tu inmobiliaria' : ''}.
          </p>
        </div>

        <ProfileForm />

        {isAgencyAdmin && !hasAgency && <AgencyForm mode="create" />}

        {hasAgency && isLoadingAgency && (
          <Card>
            <CardContent className="flex items-center justify-center py-10">
              <div
                role="status"
                aria-label="Cargando inmobiliaria"
                className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
              />
            </CardContent>
          </Card>
        )}

        {hasAgency && agency && isAgencyAdmin && <AgencyForm mode="edit" agency={agency} />}

        {hasAgency && agency && !isAgencyAdmin && (
          <Card>
            <CardHeader>
              <CardTitle>Datos de la inmobiliaria</CardTitle>
              <CardDescription>
                Solo el administrador de tu inmobiliaria puede editar esta información.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs text-muted-foreground">Nombre</span>
                <p className="font-medium">{agency.name}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">NIT</span>
                <p className="font-medium">{agency.nit ?? 'No registrado'}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Teléfono</span>
                <p className="font-medium">{agency.phone ?? 'No registrado'}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Dirección</span>
                <p className="font-medium">{agency.address ?? 'No registrada'}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

export default SettingsPage;
