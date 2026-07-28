import DashboardLayout from '@/components/common/DashboardLayout';
import ProfileForm from '@/components/common/ProfileForm';

function ProfilePage(): JSX.Element {
  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-xl font-semibold">Tu perfil</h1>
          <p className="text-sm text-muted-foreground">
            Mantén actualizada tu información de contacto.
          </p>
        </div>
        <ProfileForm />
      </div>
    </DashboardLayout>
  );
}

export default ProfilePage;
