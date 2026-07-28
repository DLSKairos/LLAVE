import {
  CONTRACT_STATUS,
  formatCurrency,
  SERVICE_BILL_STATUS,
  SERVICE_MODE,
  SERVICE_MODE_LABELS,
  type ContractStatus,
  type Property,
  type ServiceBillWithSplits,
} from '@llave/shared';
import { Split, Users } from 'lucide-react';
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
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import ServiceUnitsManager from '@/components/common/service-bill/ServiceUnitsManager';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { getApiErrorMessage } from '@/lib/api';
import { useContracts } from '@/services/contract.service';
import { useNotifyServiceBill, useSplitServiceBill } from '@/services/service-bill.service';
import { useUser } from '@/services/user.service';

const ACTIVE_CONTRACT_STATUSES: readonly ContractStatus[] = [
  CONTRACT_STATUS.ACTIVE,
  CONTRACT_STATUS.EXPIRING_SOON,
];
const MAX_CONTRACTS_LOOKUP = 100;

interface ContractServiceUnitsSectionProps {
  contractId: string;
  tenantId: string;
}

/** Resuelve el nombre del arrendatario del contrato antes de mostrar su gestor de unidades. */
function ContractServiceUnitsSection({
  contractId,
  tenantId,
}: ContractServiceUnitsSectionProps): JSX.Element {
  const { data: tenant } = useUser(tenantId);
  return (
    <ServiceUnitsManager contractId={contractId} tenantLabel={tenant?.name ?? 'Cargando...'} />
  );
}

interface ServiceBillSplitPanelProps {
  bill: ServiceBillWithSplits;
  property: Property;
}

/**
 * Sección "División" del recibo (sección 7, Bloque 9): explica el
 * `serviceMode` del inmueble, gestiona las `ServiceUnit` de cada contrato
 * activo cuando el modo es `SHARED_PERSONS`, y expone los botones "Dividir
 * recibo" y "Notificar arrendatarios" — con la tabla de splits resultante.
 */
function ServiceBillSplitPanel({ bill, property }: ServiceBillSplitPanelProps): JSX.Element {
  const { data: contractsData } = useContracts({ limit: MAX_CONTRACTS_LOOKUP });
  const activeContracts = (contractsData?.items ?? []).filter(
    (contract) =>
      contract.propertyId === property.id && ACTIVE_CONTRACT_STATUSES.includes(contract.status),
  );

  const splitMutation = useSplitServiceBill();
  const notifyMutation = useNotifyServiceBill();

  const isNotified = bill.status === SERVICE_BILL_STATUS.NOTIFIED;
  const hasPendingSplitsToNotify = bill.splits.some((split) => !split.notifiedAt);

  const handleSplit = async (): Promise<void> => {
    try {
      await splitMutation.mutateAsync(bill.id);
      toast.success('El recibo fue dividido entre las unidades del inmueble.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos dividir el recibo.'));
    }
  };

  const handleNotify = async (): Promise<void> => {
    try {
      await notifyMutation.mutateAsync(bill.id);
      toast.success('Notificamos a los arrendatarios su parte del recibo.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos notificar a los arrendatarios.'));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border bg-muted/40 p-4">
        <p className="text-sm font-medium">{SERVICE_MODE_LABELS[property.serviceMode]}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {property.serviceMode === SERVICE_MODE.SINGLE &&
            'El 100% del recibo se asigna al arrendatario del contrato activo de este inmueble.'}
          {property.serviceMode === SERVICE_MODE.SHARED_PERSONS &&
            'El recibo se divide proporcionalmente según el número de personas de cada unidad configurada abajo.'}
          {property.serviceMode === SERVICE_MODE.INDEPENDENT &&
            'Cada unidad debería tener su propio recibo. Si el inmueble tiene una sola unidad activa, este recibo se le asigna completo.'}
        </p>
      </div>

      {property.serviceMode === SERVICE_MODE.SHARED_PERSONS && !isNotified && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium">Unidades por contrato activo</p>
          {activeContracts.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Este inmueble no tiene contratos activos sobre los que configurar unidades.
            </p>
          ) : (
            activeContracts.map((contract) => (
              <ContractServiceUnitsSection
                key={contract.id}
                contractId={contract.id}
                tenantId={contract.tenantId}
              />
            ))
          )}
        </div>
      )}

      {!isNotified && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" className="sm:self-start" disabled={splitMutation.isPending}>
              <Split className="size-4" aria-hidden="true" />
              {bill.splits.length > 0 ? 'Volver a dividir' : 'Dividir recibo'}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Dividir este recibo?</AlertDialogTitle>
              <AlertDialogDescription>
                {bill.splits.length > 0
                  ? 'Esto reemplaza la división anterior (sin notificar) con el monto actual del recibo.'
                  : `Esto calcula la parte de cada unidad sobre ${formatCurrency(bill.totalAmount)}, según el modo de servicios de este inmueble.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => void handleSplit()}
                disabled={splitMutation.isPending}
              >
                {splitMutation.isPending ? 'Dividiendo...' : 'Sí, dividir'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {bill.splits.length > 0 && (
        <div className="flex flex-col gap-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unidad</TableHead>
                <TableHead>Personas</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Notificado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bill.splits.map((split) => (
                <TableRow key={split.id}>
                  <TableCell className="flex items-center gap-2 font-medium">
                    <Users className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    {split.unitName}
                  </TableCell>
                  <TableCell>{split.persons}</TableCell>
                  <TableCell>{formatCurrency(split.amount)}</TableCell>
                  <TableCell>
                    {split.notifiedAt ? (
                      <Badge variant="success">Sí</Badge>
                    ) : (
                      <Badge variant="warning">No</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {hasPendingSplitsToNotify && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="sm:self-start"
                  disabled={notifyMutation.isPending}
                >
                  Notificar arrendatarios
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Notificar a los arrendatarios?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Cada arrendatario recibirá una notificación con el monto que le corresponde
                    pagar de este recibo. Una vez notificado, no podrás corregir los datos del
                    recibo.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => void handleNotify()}
                    disabled={notifyMutation.isPending}
                  >
                    {notifyMutation.isPending ? 'Notificando...' : 'Sí, notificar'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      )}
    </div>
  );
}

export default ServiceBillSplitPanel;
