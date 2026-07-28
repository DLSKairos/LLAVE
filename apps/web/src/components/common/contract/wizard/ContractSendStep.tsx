import {
  formatCurrency,
  formatDateLong,
  type ContractConditionsStepInput,
  type Property,
  type UserPublic,
} from '@llave/shared';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';

interface ContractSendStepProps {
  property: Property | undefined;
  tenant: UserPublic;
  conditions: ContractConditionsStepInput;
  isSending: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onSend: () => void;
}

/** Paso 5 del wizard de contrato: resumen final y envío para firma (`POST /:id/send`). */
function ContractSendStep({
  property,
  tenant,
  conditions,
  isSending,
  errorMessage,
  onBack,
  onSend,
}: ContractSendStepProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      <FormError message={errorMessage} />

      <dl className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Inmueble</dt>
          <dd className="font-medium">{property?.name ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Arrendatario</dt>
          <dd className="font-medium">
            {tenant.name} ({tenant.email})
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Canon mensual</dt>
          <dd className="font-medium">{formatCurrency(conditions.canon)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Depósito</dt>
          <dd className="font-medium">
            {conditions.depositRequired
              ? formatCurrency(conditions.depositAmount)
              : 'No requiere depósito'}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-muted-foreground">Vigencia</dt>
          <dd className="font-medium">
            {formatDateLong(conditions.startDate)} — {formatDateLong(conditions.endDate)}
          </dd>
        </div>
      </dl>

      <p className="text-sm text-muted-foreground">
        Al enviar, {tenant.name} recibirá un correo para revisar y firmar el contrato. El contrato
        quedará activo cuando ambas partes lo hayan firmado.
      </p>

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSending}>
          Atrás
        </Button>
        <Button type="button" onClick={onSend} disabled={isSending}>
          {isSending ? 'Enviando...' : 'Enviar para firma'}
        </Button>
      </div>
    </div>
  );
}

export default ContractSendStep;
