import ProfileForm from '@/components/common/ProfileForm';
import DashboardLayout from '@/components/common/DashboardLayout';
import TenantReviewsProfile from '@/components/common/review/TenantReviewsProfile';
import { useAuthStore } from '@/stores/auth.store';

function ProfilePage(): JSX.Element {
  const user = useAuthStore((state) => state.user);

  return (
    <DashboardLayout roleLabel="Panel del arrendatario">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-xl font-semibold">Tu perfil</h1>
          <p className="text-sm text-muted-foreground">
            Mantén actualizada tu información de contacto.
          </p>
        </div>
        <ProfileForm />

        <div>
          <h2 className="text-lg font-semibold">Tus calificaciones</h2>
          <p className="text-sm text-muted-foreground">
            Cuando termines un contrato, tu arrendador puede calificarte. Este es tu perfil de
            arrendatario verificado.
          </p>
        </div>

        {user && (
          <TenantReviewsProfile tenantId={user.id} tenantName={user.name} perspective="own" />
        )}
      </div>
    </DashboardLayout>
  );
}

export default ProfilePage;
