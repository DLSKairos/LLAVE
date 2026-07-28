import {
  CONTRACT_STATUS,
  CONTRACT_STATUS_LABELS,
  formatCurrency,
  formatDateShort,
  type ContractStatus,
} from '@llave/shared';
import { FileText, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import QueryErrorState from '@/components/common/QueryErrorState';
import ContractPropertyCell from '@/components/common/contract/ContractPropertyCell';
import ContractStatusBadge from '@/components/common/contract/ContractStatusBadge';
import ContractTenantCell from '@/components/common/contract/ContractTenantCell';
import { Button } from '@/components/ui/Button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { useContracts } from '@/services/contract.service';

const PAGE_SIZE = 20;
const ALL_VALUE = 'ALL';

interface ContractsListViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté viendo la lista. */
  basePath: string;
}

/** Lista de contratos (sección 8.2 y 8.4): tabla con filtro de estado y paginación. */
function ContractsListView({ basePath }: ContractsListViewProps): JSX.Element {
  const [filters, setFilters] = useState<{ status?: ContractStatus; page: number }>({ page: 1 });

  const { data, isLoading, isError, refetch } = useContracts({ ...filters, limit: PAGE_SIZE });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Contratos</h1>
          <p className="text-sm text-muted-foreground">
            Gestiona los contratos de arrendamiento de tus inmuebles.
          </p>
        </div>
        <Button asChild>
          <Link to={`${basePath}/contracts/new`}>
            <Plus className="size-4" aria-hidden="true" />
            Nuevo contrato
          </Link>
        </Button>
      </div>

      <Select
        value={filters.status ?? ALL_VALUE}
        onValueChange={(next) =>
          setFilters({ page: 1, status: next === ALL_VALUE ? undefined : (next as ContractStatus) })
        }
      >
        <SelectTrigger aria-label="Filtrar por estado del contrato" className="sm:max-w-xs">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>Todos los estados</SelectItem>
          {Object.values(CONTRACT_STATUS).map((status) => (
            <SelectItem key={status} value={status}>
              {CONTRACT_STATUS_LABELS[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div
            role="status"
            aria-label="Cargando contratos"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </div>
      ) : isError ? (
        <QueryErrorState
          message="No pudimos cargar tus contratos."
          onRetry={() => void refetch()}
        />
      ) : data && data.items.length > 0 ? (
        <div className="flex flex-col gap-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Inmueble</TableHead>
                <TableHead>Arrendatario</TableHead>
                <TableHead>Canon</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Vigencia</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((contract) => (
                <TableRow key={contract.id}>
                  <TableCell>
                    <ContractPropertyCell propertyId={contract.propertyId} />
                  </TableCell>
                  <TableCell>
                    <ContractTenantCell tenantId={contract.tenantId} />
                  </TableCell>
                  <TableCell>{formatCurrency(contract.canon)}</TableCell>
                  <TableCell>
                    <ContractStatusBadge status={contract.status} />
                  </TableCell>
                  <TableCell>
                    {formatDateShort(contract.startDate)} – {formatDateShort(contract.endDate)}
                  </TableCell>
                  <TableCell>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`${basePath}/contracts/${contract.id}`}>Ver</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            itemsLabel={data.total === 1 ? 'contrato' : 'contratos'}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        </div>
      ) : (
        <EmptyState
          icon={<FileText className="size-6" aria-hidden="true" />}
          title="Todavía no tienes contratos"
          description="Crea tu primer contrato de arrendamiento para empezar a gestionar la relación con tu arrendatario."
          action={
            <Button asChild>
              <Link to={`${basePath}/contracts/new`}>
                <Plus className="size-4" aria-hidden="true" />
                Nuevo contrato
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
}

export default ContractsListView;
