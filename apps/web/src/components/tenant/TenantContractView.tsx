import {
  CONTRACT_STATUS,
  formatCurrency,
  formatDateLong,
  type Contract,
  type ContractStatus,
} from '@llave/shared';
import { Download, FileText, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import EmptyState from '@/components/common/EmptyState';
import QueryErrorState from '@/components/common/QueryErrorState';
import SignatureDialog from '@/components/common/SignatureDialog';
import ContractIpcHistory from '@/components/common/contract/ContractIpcHistory';
import ContractSignatureTimeline from '@/components/common/contract/ContractSignatureTimeline';
import ContractStatusBadge from '@/components/common/contract/ContractStatusBadge';
import InventoryListPanel from '@/components/common/inventory/InventoryListPanel';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { getApiErrorMessage } from '@/lib/api';
import { useContractPdfUrl, useContracts, useSignContract } from '@/services/contract.service';
import { useProperty } from '@/services/property.service';
import { useUser } from '@/services/user.service';

/** Orden de relevancia: primero el contrato vigente o más cerca de estarlo. */
const STATUS_PRIORITY: Record<ContractStatus, number> = {
  [CONTRACT_STATUS.ACTIVE]: 0,
  [CONTRACT_STATUS.EXPIRING_SOON]: 1,
  [CONTRACT_STATUS.SIGNED_BY_TENANT]: 2,
  [CONTRACT_STATUS.SENT]: 3,
  [CONTRACT_STATUS.DRAFT]: 4,
  [CONTRACT_STATUS.EXPIRED]: 5,
  [CONTRACT_STATUS.TERMINATED]: 6,
};

function pickRelevantContract(items: Contract[]): Contract | undefined {
  return [...items].sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status])[0];
}

/**
 * `/tenant/contract` (sección 8.3): contrato activo/pendiente del
 * arrendatario. Se toma el más relevante entre todos sus contratos.
 */
function TenantContractView(): JSX.Element {
  const { data, isLoading, isError, refetch } = useContracts({ limit: 50 });
  const contract = data ? pickRelevantContract(data.items) : undefined;

  const { data: property } = useProperty(contract?.propertyId);
  const { data: landlord } = useUser(contract?.landlordId);

  const signContractMutation = useSignContract();
  const contractPdfUrlMutation = useContractPdfUrl();

  const handleSign = async (payload: {
    signatureSvg: string;
    gps: { lat: number; lng: number };
  }): Promise<void> => {
    if (!contract) return;
    await signContractMutation.mutateAsync({ id: contract.id, dto: payload });
  };

  const handleDownloadPdf = async (): Promise<void> => {
    if (!contract) return;
    try {
      const { url } = await contractPdfUrlMutation.mutateAsync(contract.id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos descargar el PDF del contrato.'));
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

  if (isError) {
    return (
      <QueryErrorState message="No pudimos cargar tu contrato." onRetry={() => void refetch()} />
    );
  }

  if (!contract) {
    return (
      <EmptyState
        icon={<FileText className="size-6" aria-hidden="true" />}
        title="Aún no tienes contratos"
        description="Cuando tu arrendador cree un contrato para ti, lo verás aquí para revisarlo y firmarlo."
      />
    );
  }

  const canSign = contract.status === CONTRACT_STATUS.SENT;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">Mi contrato</h1>
          <ContractStatusBadge status={contract.status} />
        </div>
        {property && (
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {property.name} — {property.address}, {property.city}
          </p>
        )}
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
        <CardContent className="flex flex-col gap-4">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Arrendador</dt>
              <dd className="font-medium">
                {landlord ? `${landlord.name} (${landlord.email})` : 'Cargando...'}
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

          <div className="flex flex-wrap gap-2">
            {canSign && (
              <SignatureDialog
                triggerLabel="Firmar contrato"
                dialogTitle="Firma del arrendatario"
                dialogDescription="Tu firma quedará registrada junto con tu ubicación y la fecha actual."
                successMessage="Firmaste el contrato. El arrendador debe firmarlo para activarlo."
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
          </div>

          {contract.contractText && (
            <details className="rounded-md border p-4">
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

      <ContractIpcHistory contractId={contract.id} />

      <Card>
        <CardHeader>
          <CardTitle>Inventario</CardTitle>
        </CardHeader>
        <CardContent>
          <InventoryListPanel
            contract={contract}
            basePath="/tenant"
            viewerRole="tenant"
            showItemsInline
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default TenantContractView;
