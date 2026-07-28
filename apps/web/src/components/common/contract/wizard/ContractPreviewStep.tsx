import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';

interface ContractPreviewStepProps {
  contractText: string;
  onTextChange: (text: string) => void;
  isSaving: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onNext: () => void;
}

/**
 * Paso 4 del wizard de contrato: vista previa del texto generado por IA
 * (`AiService.generateContract`), editable. Al avanzar, el wizard guarda los
 * cambios con `PATCH /:id` si el texto fue modificado.
 */
function ContractPreviewStep({
  contractText,
  onTextChange,
  isSaving,
  errorMessage,
  onBack,
  onNext,
}: ContractPreviewStepProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      <FormError message={errorMessage} />

      <p className="text-sm text-muted-foreground">
        Este es el contrato generado automáticamente según la Ley 820 de 2003. Puedes editarlo
        directamente antes de enviarlo a firma.
      </p>

      <Textarea
        value={contractText}
        onChange={(event) => onTextChange(event.target.value)}
        className="min-h-[420px] font-mono text-xs leading-relaxed"
        aria-label="Texto del contrato"
      />

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSaving}>
          Atrás
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={isSaving || contractText.trim().length === 0}
        >
          {isSaving ? 'Guardando...' : 'Siguiente'}
        </Button>
      </div>
    </div>
  );
}

export default ContractPreviewStep;
