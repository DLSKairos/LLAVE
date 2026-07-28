import type { UserPublic } from '@llave/shared';
import { useState } from 'react';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';
import { useInviteTenant } from '@/services/user.service';

interface ContractTenantStepProps {
  initialTenant?: UserPublic | null;
  onBack: () => void;
  onNext: (tenant: UserPublic) => void;
}

/**
 * Paso 2 del wizard de contrato: datos del arrendatario. El backend no
 * expone una búsqueda por correo, así que se reutiliza `invite-tenant`
 * (idempotente: si el correo ya existe como TENANT lo reutiliza; si no,
 * crea la cuenta y envía la invitación) para resolver el `tenantId`.
 */
function ContractTenantStep({
  initialTenant,
  onBack,
  onNext,
}: ContractTenantStepProps): JSX.Element {
  const [email, setEmail] = useState(initialTenant?.email ?? '');
  const [name, setName] = useState(initialTenant?.name ?? '');
  const [tenant, setTenant] = useState<UserPublic | null>(initialTenant ?? null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inviteTenantMutation = useInviteTenant();

  const handleFindOrInvite = async (): Promise<void> => {
    if (!email.trim()) return;
    setErrorMessage(null);
    try {
      const result = await inviteTenantMutation.mutateAsync({
        email: email.trim(),
        name: name.trim() || undefined,
      });
      setTenant(result);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos validar este correo. Intenta de nuevo.'),
      );
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <FormError message={errorMessage} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="tenant-email">Correo del arrendatario</Label>
        <Input
          id="tenant-email"
          type="email"
          autoComplete="email"
          placeholder="correo@ejemplo.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setTenant(null);
          }}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="tenant-name">Nombre (opcional, solo si aún no tiene cuenta en LLAVE)</Label>
        <Input
          id="tenant-name"
          placeholder="Nombre completo"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setTenant(null);
          }}
        />
      </div>

      <Button
        type="button"
        variant="outline"
        className="sm:self-start"
        disabled={!email.trim() || inviteTenantMutation.isPending}
        onClick={() => void handleFindOrInvite()}
      >
        {inviteTenantMutation.isPending ? 'Buscando...' : 'Buscar o invitar arrendatario'}
      </Button>

      {tenant && (
        <div className="rounded-md border p-3 text-sm">
          <p className="font-medium">{tenant.name}</p>
          <p className="text-muted-foreground">{tenant.email}</p>
          {tenant.emailVerified ? (
            <p className="mt-1 text-emerald-700">
              Este arrendatario ya tiene una cuenta activa en LLAVE.
            </p>
          ) : (
            <p className="mt-1 text-amber-700">
              Le enviamos una invitación por correo. Podrá firmar el contrato una vez la acepte y
              cree su contraseña.
            </p>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Atrás
        </Button>
        <Button type="button" disabled={!tenant} onClick={() => tenant && onNext(tenant)}>
          Siguiente
        </Button>
      </div>
    </div>
  );
}

export default ContractTenantStep;
