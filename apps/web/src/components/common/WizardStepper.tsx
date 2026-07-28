import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WizardStepperProps {
  currentStep: number;
  steps: string[];
}

/** Indicador de progreso genérico, reutilizado por los wizards de creación de inmueble y de contrato. */
function WizardStepper({ currentStep, steps }: WizardStepperProps): JSX.Element {
  return (
    <ol className="flex w-full items-center gap-2 overflow-x-auto pb-1">
      {steps.map((label, index) => {
        const stepNumber = index + 1;
        const isCompleted = stepNumber < currentStep;
        const isCurrent = stepNumber === currentStep;

        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <div className="flex shrink-0 items-center gap-2">
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  isCompleted && 'bg-primary text-primary-foreground',
                  isCurrent && 'border-2 border-primary text-primary',
                  !isCompleted && !isCurrent && 'border border-input text-muted-foreground',
                )}
                aria-hidden="true"
              >
                {isCompleted ? <Check className="size-3.5" /> : stepNumber}
              </span>
              <span
                className={cn(
                  'whitespace-nowrap text-xs font-medium sm:text-sm',
                  isCurrent ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {label}
              </span>
            </div>
            {stepNumber < steps.length && (
              <div className="h-px flex-1 bg-border" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default WizardStepper;
