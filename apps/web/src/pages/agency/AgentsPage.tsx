import { Users } from 'lucide-react';
import AgencyForm from '@/components/agency/AgencyForm';
import AgentsTable from '@/components/agency/AgentsTable';
import DashboardLayout from '@/components/common/DashboardLayout';
import InviteByEmailDialog from '@/components/common/InviteByEmailDialog';
import { Card, CardContent } from '@/components/ui/Card';
import { useAgents, useInviteAgent } from '@/services/agency.service';
import { useAuthStore } from '@/stores/auth.store';

function AgentsPage(): JSX.Element {
  const hasAgency = useAuthStore((state) => Boolean(state.user?.agencyId));

  return (
    <DashboardLayout roleLabel="Panel de la inmobiliaria">
      {hasAgency ? (
        <AgentsPageContent />
      ) : (
        <div className="mx-auto max-w-2xl">
          <AgencyForm mode="create" />
        </div>
      )}
    </DashboardLayout>
  );
}

function AgentsPageContent(): JSX.Element {
  const { data: agents, isLoading } = useAgents();
  const inviteAgentMutation = useInviteAgent();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Agentes</h1>
          <p className="text-sm text-muted-foreground">
            Gestiona los agentes que trabajan en tu inmobiliaria.
          </p>
        </div>
        <InviteByEmailDialog
          triggerLabel="Invitar agente"
          dialogTitle="Invitar un agente"
          dialogDescription="Le enviaremos un correo con un enlace para que cree su cuenta y se una a tu inmobiliaria."
          submitLabel="Enviar invitación"
          onInvite={(email) => inviteAgentMutation.mutateAsync({ email })}
          successMessage={(email) => `Invitación enviada a ${email}.`}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-10">
              <div
                role="status"
                aria-label="Cargando agentes"
                className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
              />
            </div>
          ) : agents && agents.length > 0 ? (
            <AgentsTable agents={agents} />
          ) : (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <Users className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                Todavía no tienes agentes. Invita al primero para empezar a asignarle inmuebles.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default AgentsPage;
