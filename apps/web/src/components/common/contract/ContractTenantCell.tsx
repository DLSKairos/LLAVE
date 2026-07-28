import { useUser } from '@/services/user.service';

interface ContractTenantCellProps {
  tenantId: string;
}

/** Igual que `ContractPropertyCell`, pero resolviendo el nombre del arrendatario. */
function ContractTenantCell({ tenantId }: ContractTenantCellProps): JSX.Element {
  const { data: tenant, isLoading } = useUser(tenantId);

  if (isLoading) {
    return <span className="text-muted-foreground">Cargando...</span>;
  }

  return <span>{tenant?.name ?? 'Arrendatario no disponible'}</span>;
}

export default ContractTenantCell;
