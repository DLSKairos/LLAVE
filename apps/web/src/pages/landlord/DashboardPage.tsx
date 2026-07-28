import DashboardLayout from '@/components/common/DashboardLayout';
import InviteByEmailDialog from '@/components/common/InviteByEmailDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useInviteTenant } from '@/services/user.service';

function DashboardPage(): JSX.Element {
  const inviteTenantMutation = useInviteTenant();

  return (
    <DashboardLayout roleLabel="Panel del arrendador">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold">Panel del arrendador</h1>
            <p className="text-sm text-muted-foreground">
              Aquí verás el resumen de tus inmuebles, pagos y contratos.
            </p>
          </div>
          <InviteByEmailDialog
            triggerLabel="Invitar arrendatario"
            dialogTitle="Invitar un arrendatario"
            dialogDescription="Le enviaremos un correo con un enlace para que cree su cuenta gratuita en LLAVE."
            submitLabel="Enviar invitación"
            onInvite={(email) => inviteTenantMutation.mutateAsync({ email })}
            successMessage={(email) => `Invitación enviada a ${email}.`}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Tus inmuebles</CardTitle>
            <CardDescription>
              Aquí verás el resumen de tus inmuebles, pagos y contratos (Bloque 4 en adelante).
            </CardDescription>
          </CardHeader>
          <CardContent />
        </Card>
      </div>
    </DashboardLayout>
  );
}

export default DashboardPage;
