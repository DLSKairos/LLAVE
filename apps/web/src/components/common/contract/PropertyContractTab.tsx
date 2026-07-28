import { formatCurrency, formatDateShort } from '@llave/shared';
import { FileText, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import ContractStatusBadge from '@/components/common/contract/ContractStatusBadge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { useContracts } from '@/services/contract.service';
import { useUser } from '@/services/user.service';

const MAX_CONTRACTS_LOOKUP = 100;

interface PropertyContractTabProps {
  propertyId: string;
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el inmueble. */
  basePath: string;
}

/**
 * Tab "Contrato" del detalle de inmueble: muestra el contrato más reciente
 * de este inmueble, o un CTA para crear uno nuevo. `GET /api/contracts` no
 * soporta filtrar por `propertyId` (ver `ListContractsQueryDto`), así que se
 * filtra del lado del cliente sobre los contratos propios del usuario.
 */
function PropertyContractTab({ propertyId, basePath }: PropertyContractTabProps): JSX.Element {
  const { data, isLoading } = useContracts({ limit: MAX_CONTRACTS_LOOKUP });
  const contract = data?.items.find((item) => item.propertyId === propertyId);
  const { data: tenant } = useUser(contract?.tenantId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-14">
        <div
          role="status"
          aria-label="Cargando contrato"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (!contract) {
    return (
      <EmptyState
        icon={<FileText className="size-6" aria-hidden="true" />}
        title="Este inmueble no tiene contratos"
        description="Crea un contrato de arrendamiento para este inmueble y envíalo a firma."
        action={
          <Button asChild>
            <Link to={`${basePath}/contracts/new?propertyId=${propertyId}`}>
              <Plus className="size-4" aria-hidden="true" />
              Crear contrato
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ContractStatusBadge status={contract.status} />
          <Button asChild variant="outline" size="sm">
            <Link to={`${basePath}/contracts/${contract.id}`}>Ver contrato completo</Link>
          </Button>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Arrendatario</dt>
            <dd className="font-medium">{tenant?.name ?? 'Cargando...'}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Canon mensual</dt>
            <dd className="font-medium">{formatCurrency(contract.canon)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Vigencia</dt>
            <dd className="font-medium">
              {formatDateShort(contract.startDate)} – {formatDateShort(contract.endDate)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export default PropertyContractTab;
