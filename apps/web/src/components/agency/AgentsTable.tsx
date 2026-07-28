import type { UserPublic } from '@llave/shared';
import { Trash2 } from 'lucide-react';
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
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { getApiErrorMessage } from '@/lib/api';
import { useRemoveAgent, useUpdateAgentStatus } from '@/services/agency.service';

interface AgentsTableProps {
  agents: UserPublic[];
}

/** Tabla de agentes de la inmobiliaria con acciones de activar/desactivar y eliminar. */
function AgentsTable({ agents }: AgentsTableProps): JSX.Element {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nombre</TableHead>
          <TableHead>Correo</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="text-right">Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {agents.map((agent) => (
          <AgentRow key={agent.id} agent={agent} />
        ))}
      </TableBody>
    </Table>
  );
}

function AgentRow({ agent }: { agent: UserPublic }): JSX.Element {
  const updateStatusMutation = useUpdateAgentStatus();
  const removeAgentMutation = useRemoveAgent();

  const handleToggle = async (checked: boolean): Promise<void> => {
    try {
      await updateStatusMutation.mutateAsync({ agentId: agent.id, isActive: checked });
      toast.success(checked ? `${agent.name} fue activado.` : `${agent.name} fue desactivado.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos actualizar el estado del agente.'));
    }
  };

  const handleRemove = async (): Promise<void> => {
    try {
      await removeAgentMutation.mutateAsync(agent.id);
      toast.success(`${agent.name} fue eliminado de tu inmobiliaria.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos eliminar al agente.'));
    }
  };

  return (
    <TableRow>
      <TableCell className="font-medium">{agent.name}</TableCell>
      <TableCell className="text-muted-foreground">{agent.email}</TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Switch
            checked={agent.isActive}
            disabled={updateStatusMutation.isPending}
            onCheckedChange={(checked) => void handleToggle(checked)}
            aria-label={agent.isActive ? `Desactivar a ${agent.name}` : `Activar a ${agent.name}`}
          />
          <span className="text-xs text-muted-foreground">
            {agent.isActive ? 'Activo' : 'Inactivo'}
          </span>
        </div>
      </TableCell>
      <TableCell className="text-right">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Eliminar a ${agent.name}`}
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar a {agent.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción desvincula al agente de tu inmobiliaria y desactiva su cuenta. Podrás
                invitarlo de nuevo más adelante si lo necesitas.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => void handleRemove()}
                disabled={removeAgentMutation.isPending}
              >
                {removeAgentMutation.isPending ? 'Eliminando...' : 'Sí, eliminar'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}

export default AgentsTable;
