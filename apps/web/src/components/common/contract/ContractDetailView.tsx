import { CONTRACT_STATUS, formatCurrency, formatDateLong } from '@llave/shared';
import { Download, MapPin, Star, XCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import ContractIpcHistory from '@/components/common/contract/ContractIpcHistory';
import ContractSignatureTimeline from '@/components/common/contract/ContractSignatureTimeline';
import InventoryListPanel from '@/components/common/inventory/InventoryListPanel';
import ContractStatusBadge from '@/components/common/contract/ContractStatusBadge';
import RenewContractDialog from '@/components/common/contract/RenewContractDialog';
import ReviewContractDialog from '@/components/common/review/ReviewContractDialog';
import SignatureDialog from '@/components/common/SignatureDialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { getApiErrorMessage } from '@/lib/api';
import {
  useContract,
  useContractPdfUrl,
  useSignContract,
  useTerminateContract,
} from '@/services/contract.service';
import { useUser } from '@/services/user.service';

const LANDLORD_PRE_SIGN_STATUSES = [CONTRACT_STATUS.DRAFT, CONTRACT_STATUS.SENT] as const;

interface ContractDetailViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el contrato. */
  basePath: string;
}

/**
 * Detalle de un contrato (sección 8.2 y 8.4) para el arrendador/staff de
 * agencia: timeline de firma, datos, texto colapsable, firma biométrica,
 * descarga de PDF, renovación y terminación.
 */
function ContractDetailView({ basePath }: ContractDetailViewProps): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: contract, isLoading, isError } = useContract(id);
  const { data: tenant } = useUser(contract?.tenantId);

  const signContractMutation = useSignContract();
  const terminateContractMutation = useTerminateContract();
  const contractPdfUrlMutation = useContractPdfUrl();

  const handleSign = async (payload: {
    signatureSvg: string;
    gps: { lat: number; lng: number };
  }): Promise<void> => {
    if (!id) return;
    await signContractMutation.mutateAsync({ id, dto: payload });
  };

  const handleDownloadPdf = async (): Promise<void> => {
    if (!id) return;
    try {
      const { url } = await contractPdfUrlMutation.mutateAsync(id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos descargar el PDF del contrato.'));
    }
  };

  const handleRenewed = (newContractId: string): void => {
    navigate(`${basePath}/contracts/${newContractId}`);
  };

  const handleTerminate = async (): Promise<void> => {
    if (!id) return;
    try {
      await terminateContractMutation.mutateAsync(id);
      toast.success('El contrato fue terminado.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos terminar el contrato.'));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando contrato"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError || !contract) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar este contrato. Puede que no exista o no tengas acceso a él.
      </p>
    );
  }

  const canPreSign = LANDLORD_PRE_SIGN_STATUSES.includes(
    contract.status as (typeof LANDLORD_PRE_SIGN_STATUSES)[number],
  );
  const canActivate = contract.status === CONTRACT_STATUS.SIGNED_BY_TENANT;
  const canSign = canPreSign || canActivate;
  const canRenew =
    contract.status === CONTRACT_STATUS.ACTIVE || contract.status === CONTRACT_STATUS.EXPIRING_SOON;
  const canTerminate = contract.status === CONTRACT_STATUS.ACTIVE;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold">Contrato de {contract.property.name}</h1>
            <ContractStatusBadge status={contract.status} />
          </div>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {contract.property.address}, {contract.property.city}
          </p>
        </div>

        <div className="flex flex-wrap shrink-0 gap-2">
          {canSign && (
            <SignatureDialog
              triggerLabel={canActivate ? 'Firmar y activar contrato' : 'Firmar contrato'}
              dialogTitle="Firma del arrendador"
              dialogDescription="Tu firma quedará registrada junto con tu ubicación y la fecha actual."
              successMessage={
                canActivate
                  ? 'Firmaste el contrato: ahora está activo.'
                  : 'Tu firma fue registrada.'
              }
              onSign={handleSign}
            />
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void handleDownloadPdf()}
            disabled={!contract.pdfUrl || contractPdfUrlMutation.isPending}
          >
            <Download className="size-4" aria-hidden="true" />
            {contractPdfUrlMutation.isPending ? 'Abriendo...' : 'Descargar PDF'}
          </Button>

          {canRenew && <RenewContractDialog contract={contract} onRenewed={handleRenewed} />}

          {canTerminate && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="outline">
                  <XCircle className="size-4 text-destructive" aria-hidden="true" />
                  Terminar contrato
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Terminar este contrato anticipadamente?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción no se puede deshacer. El inmueble quedará disponible de nuevo y se
                    notificará al arrendatario.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => void handleTerminate()}
                    disabled={terminateContractMutation.isPending}
                  >
                    {terminateContractMutation.isPending
                      ? 'Terminando...'
                      : 'Sí, terminar contrato'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <ContractSignatureTimeline status={contract.status} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Datos del contrato</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Arrendatario</dt>
              <dd className="flex flex-wrap items-center gap-2 font-medium">
                {tenant ? `${tenant.name} (${tenant.email})` : 'Cargando...'}
                <Link
                  to={`${basePath}/tenants/${contract.tenantId}`}
                  className="inline-flex items-center gap-1 text-xs font-normal text-primary hover:underline"
                >
                  <Star className="size-3" aria-hidden="true" />
                  Ver calificaciones del arrendatario
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Canon mensual</dt>
              <dd className="font-medium">{formatCurrency(contract.canon)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Vigencia</dt>
              <dd className="font-medium">
                {formatDateLong(contract.startDate)} — {formatDateLong(contract.endDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Depósito</dt>
              <dd className="font-medium">
                {contract.depositRequired
                  ? formatCurrency(contract.depositAmount)
                  : 'No requiere depósito'}
              </dd>
            </div>
            {contract.specialConditions && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Condiciones especiales</dt>
                <dd className="font-medium">{contract.specialConditions}</dd>
              </div>
            )}
          </dl>

          {contract.contractText && (
            <details className="mt-4 rounded-md border p-4">
              <summary className="cursor-pointer text-sm font-medium">
                Ver texto completo del contrato
              </summary>
              <pre className="mt-3 max-h-[420px] overflow-auto whitespace-pre-wrap font-mono text-xs text-muted-foreground">
                {contract.contractText}
              </pre>
            </details>
          )}
        </CardContent>
      </Card>

      <ReviewContractDialog contractId={contract.id} contractStatus={contract.status} />

      <ContractIpcHistory contractId={contract.id} />

      <Tabs defaultValue="inventory">
        <TabsList>
          <TabsTrigger value="inventory">Inventario</TabsTrigger>
        </TabsList>
        <TabsContent value="inventory">
          <InventoryListPanel contract={contract} basePath={basePath} viewerRole="landlord" />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default ContractDetailView;
