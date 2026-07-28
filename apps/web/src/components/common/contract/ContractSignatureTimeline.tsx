import { CONTRACT_STATUS, type ContractStatus } from '@llave/shared';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Secuencia principal de firma del contrato (sección 8.2). */
const SIGNATURE_STEPS: Array<{ status: ContractStatus; label: string }> = [
  { status: CONTRACT_STATUS.DRAFT, label: 'Borrador' },
  { status: CONTRACT_STATUS.SENT, label: 'Enviado' },
  { status: CONTRACT_STATUS.SIGNED_BY_TENANT, label: 'Firmado por el arrendatario' },
  { status: CONTRACT_STATUS.ACTIVE, label: 'Activo' },
];

/**
 * Los estados posteriores a ACTIVE (por vencer, vencido, terminado) son
 * variaciones de un contrato que ya completó el ciclo de firma: se muestran
 * como si estuvieran en el último paso, y el estado real se ve en el badge
 * del encabezado del detalle.
 */
function getCurrentIndex(status: ContractStatus): number {
  const index = SIGNATURE_STEPS.findIndex((step) => step.status === status);
  return index >= 0 ? index : SIGNATURE_STEPS.length - 1;
}

interface ContractSignatureTimelineProps {
  status: ContractStatus;
}

/** Timeline visual del proceso de firma: Borrador → Enviado → Firmado tenant → Activo. */
function ContractSignatureTimeline({ status }: ContractSignatureTimelineProps): JSX.Element {
  const currentIndex = getCurrentIndex(status);

  return (
    <ol className="flex w-full items-center gap-2 overflow-x-auto pb-1">
      {SIGNATURE_STEPS.map((step, index) => {
        const isCompleted =
          index < currentIndex || (index === currentIndex && index === SIGNATURE_STEPS.length - 1);
        const isCurrent = index === currentIndex && !isCompleted;

        return (
          <li key={step.status} className="flex flex-1 items-center gap-2">
            <div className="flex shrink-0 flex-col items-center gap-1 sm:flex-row">
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  isCompleted && 'bg-primary text-primary-foreground',
                  isCurrent && 'border-2 border-primary text-primary',
                  !isCompleted && !isCurrent && 'border border-input text-muted-foreground',
                )}
                aria-hidden="true"
              >
                {isCompleted ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  'whitespace-nowrap text-center text-xs font-medium sm:text-left',
                  index <= currentIndex ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {step.label}
              </span>
            </div>
            {index < SIGNATURE_STEPS.length - 1 && (
              <div className="h-px flex-1 bg-border" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default ContractSignatureTimeline;
