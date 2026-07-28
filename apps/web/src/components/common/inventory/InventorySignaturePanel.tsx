import { formatDateLong, type InventoryWithItems, type SignatureGps } from '@llave/shared';
import { CheckCircle2, Circle } from 'lucide-react';
import SignatureDialog from '@/components/common/SignatureDialog';

interface InventorySignaturePanelProps {
  inventory: InventoryWithItems;
  /** `landlord` incluye también staff de agencia que gestiona el inmueble. */
  viewerRole: 'landlord' | 'tenant';
  onSign: (payload: { signatureSvg: string; gps: SignatureGps }) => Promise<unknown>;
  /** Si se define, deshabilita el botón de firma y muestra el motivo (p.ej. "sin ítems"). */
  disabledReason?: string;
}

/** Fila de estado de firma de una de las partes del acta. */
function SignatureStatusRow({
  label,
  signedAt,
}: {
  label: string;
  signedAt: string | null;
}): JSX.Element {
  return (
    <div className="flex items-center gap-2 text-sm">
      {signedAt ? (
        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
      ) : (
        <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      <span className="font-medium">{label}:</span>
      <span className="text-muted-foreground">
        {signedAt ? formatDateLong(signedAt) : 'Pendiente'}
      </span>
    </div>
  );
}

/**
 * Estado de las firmas del acta (arrendador/arrendatario) y botón de firma
 * biométrica para la parte que la esté viendo, si aún no firmó.
 */
function InventorySignaturePanel({
  inventory,
  viewerRole,
  onSign,
  disabledReason,
}: InventorySignaturePanelProps): JSX.Element {
  const viewerHasSigned =
    viewerRole === 'landlord'
      ? Boolean(inventory.landlordSignedAt)
      : Boolean(inventory.tenantSignedAt);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
        <SignatureStatusRow label="Arrendador" signedAt={inventory.landlordSignedAt} />
        <SignatureStatusRow label="Arrendatario" signedAt={inventory.tenantSignedAt} />
      </div>

      {!viewerHasSigned && (
        <div className="flex flex-col gap-1">
          <SignatureDialog
            triggerLabel="Firmar acta"
            dialogTitle={
              viewerRole === 'landlord' ? 'Firma del arrendador' : 'Firma del arrendatario'
            }
            dialogDescription="Tu firma quedará registrada junto con tu ubicación y la fecha actual."
            successMessage="Tu firma fue registrada en el acta."
            onSign={onSign}
            disabled={Boolean(disabledReason)}
          />
          {disabledReason && <p className="text-xs text-muted-foreground">{disabledReason}</p>}
        </div>
      )}
    </div>
  );
}

export default InventorySignaturePanel;
