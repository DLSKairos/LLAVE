import {
  PROPERTY_TYPE_LABELS,
  SERVICE_MODE_LABELS,
  type PropertyBasicInfoInput,
  type PropertyServiceConfigInput,
} from '@llave/shared';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';

interface ConfirmationStepProps {
  basicInfo: PropertyBasicInfoInput;
  serviceConfig: PropertyServiceConfigInput;
  photosCount: number;
  isSubmitting: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onConfirm: () => void;
}

/** Paso 4 del wizard: resumen de los datos ingresados antes de guardar. */
function ConfirmationStep({
  basicInfo,
  serviceConfig,
  photosCount,
  isSubmitting,
  errorMessage,
  onBack,
  onConfirm,
}: ConfirmationStepProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      <FormError message={errorMessage} />

      <dl className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Nombre</dt>
          <dd className="font-medium">{basicInfo.name}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Tipo</dt>
          <dd className="font-medium">{PROPERTY_TYPE_LABELS[basicInfo.type]}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Dirección</dt>
          <dd className="font-medium">{basicInfo.address}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Ciudad</dt>
          <dd className="font-medium">{basicInfo.city}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Modo de servicios</dt>
          <dd className="font-medium">{SERVICE_MODE_LABELS[serviceConfig.serviceMode]}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Unidades</dt>
          <dd className="font-medium">{serviceConfig.serviceUnits}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Fotos</dt>
          <dd className="font-medium">
            {photosCount === 0
              ? 'Ninguna foto (puedes agregarlas luego)'
              : `${photosCount} foto(s)`}
          </dd>
        </div>
        {basicInfo.description && (
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Descripción</dt>
            <dd className="font-medium">{basicInfo.description}</dd>
          </div>
        )}
      </dl>

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
          Atrás
        </Button>
        <Button type="button" onClick={onConfirm} disabled={isSubmitting}>
          {isSubmitting ? 'Guardando...' : 'Guardar inmueble'}
        </Button>
      </div>
    </div>
  );
}

export default ConfirmationStep;
