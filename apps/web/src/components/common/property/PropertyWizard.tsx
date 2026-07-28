import {
  SERVICE_MODE,
  type PropertyBasicInfoInput,
  type PropertyServiceConfigInput,
} from '@llave/shared';
import { useReducer, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import BasicInfoStep from '@/components/common/property/wizard/BasicInfoStep';
import ConfirmationStep from '@/components/common/property/wizard/ConfirmationStep';
import PhotosStep from '@/components/common/property/wizard/PhotosStep';
import ServiceConfigStep from '@/components/common/property/wizard/ServiceConfigStep';
import WizardStepper from '@/components/common/WizardStepper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { getApiErrorMessage } from '@/lib/api';
import { useCreateProperty, useUploadPropertyPhotos } from '@/services/property.service';

const STEP_LABELS = ['Información básica', 'Fotos', 'Servicios', 'Confirmación'];

const EMPTY_BASIC_INFO: PropertyBasicInfoInput = {
  name: '',
  address: '',
  city: '',
  type: 'APARTMENT',
  description: '',
};
const EMPTY_SERVICE_CONFIG: PropertyServiceConfigInput = {
  serviceMode: SERVICE_MODE.SINGLE,
  serviceUnits: 1,
};

interface WizardState {
  step: number;
  basicInfo: PropertyBasicInfoInput;
  photos: File[];
  serviceConfig: PropertyServiceConfigInput;
}

type WizardAction =
  | { type: 'SET_BASIC_INFO'; payload: PropertyBasicInfoInput }
  | { type: 'SET_PHOTOS'; payload: File[] }
  | { type: 'SET_SERVICE_CONFIG'; payload: PropertyServiceConfigInput }
  | { type: 'GO_TO_STEP'; payload: number };

function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'SET_BASIC_INFO':
      return { ...state, basicInfo: action.payload, step: 2 };
    case 'SET_PHOTOS':
      return { ...state, photos: action.payload };
    case 'SET_SERVICE_CONFIG':
      return { ...state, serviceConfig: action.payload, step: 4 };
    case 'GO_TO_STEP':
      return { ...state, step: action.payload };
    default:
      return state;
  }
}

interface PropertyWizardProps {
  /** `/landlord` o `/agency`, según el rol de quien esté creando el inmueble. */
  basePath: string;
}

/**
 * Wizard de 4 pasos para crear un inmueble (sección 8.2): información
 * básica, fotos, configuración de servicios y confirmación. El inmueble se
 * crea primero (`POST /`) y, si hay fotos, se suben después
 * (`POST /:id/photos`) — tal como exige el backend.
 */
function PropertyWizard({ basePath }: PropertyWizardProps): JSX.Element {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(wizardReducer, {
    step: 1,
    basicInfo: EMPTY_BASIC_INFO,
    photos: [],
    serviceConfig: EMPTY_SERVICE_CONFIG,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createPropertyMutation = useCreateProperty();
  const uploadPhotosMutation = useUploadPropertyPhotos();
  const isSubmitting = createPropertyMutation.isPending || uploadPhotosMutation.isPending;

  const handleConfirm = async (): Promise<void> => {
    setErrorMessage(null);
    try {
      const property = await createPropertyMutation.mutateAsync({
        name: state.basicInfo.name,
        address: state.basicInfo.address,
        city: state.basicInfo.city,
        type: state.basicInfo.type,
        description: state.basicInfo.description || undefined,
        serviceMode: state.serviceConfig.serviceMode,
        serviceUnits: state.serviceConfig.serviceUnits,
      });

      if (state.photos.length > 0) {
        try {
          await uploadPhotosMutation.mutateAsync({ id: property.id, files: state.photos });
        } catch {
          toast.error(
            'El inmueble se creó, pero no pudimos subir las fotos. Agrégalas desde el detalle.',
          );
          navigate(`${basePath}/properties/${property.id}`);
          return;
        }
      }

      toast.success('Tu inmueble fue creado correctamente.');
      navigate(`${basePath}/properties/${property.id}`);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos crear el inmueble. Intenta de nuevo.'));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Agregar inmueble</h1>
        <p className="text-sm text-muted-foreground">
          Completa estos 4 pasos para registrar un nuevo inmueble.
        </p>
      </div>

      <WizardStepper currentStep={state.step} steps={STEP_LABELS} />

      <Card>
        <CardHeader>
          <CardTitle>{STEP_LABELS[state.step - 1]}</CardTitle>
        </CardHeader>
        <CardContent>
          {state.step === 1 && (
            <BasicInfoStep
              defaultValues={state.basicInfo}
              onNext={(values) => dispatch({ type: 'SET_BASIC_INFO', payload: values })}
            />
          )}
          {state.step === 2 && (
            <PhotosStep
              files={state.photos}
              onFilesChange={(files) => dispatch({ type: 'SET_PHOTOS', payload: files })}
              onBack={() => dispatch({ type: 'GO_TO_STEP', payload: 1 })}
              onNext={() => dispatch({ type: 'GO_TO_STEP', payload: 3 })}
            />
          )}
          {state.step === 3 && (
            <ServiceConfigStep
              defaultValues={state.serviceConfig}
              onBack={() => dispatch({ type: 'GO_TO_STEP', payload: 2 })}
              onNext={(values) => dispatch({ type: 'SET_SERVICE_CONFIG', payload: values })}
            />
          )}
          {state.step === 4 && (
            <ConfirmationStep
              basicInfo={state.basicInfo}
              serviceConfig={state.serviceConfig}
              photosCount={state.photos.length}
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
              onBack={() => dispatch({ type: 'GO_TO_STEP', payload: 3 })}
              onConfirm={() => void handleConfirm()}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default PropertyWizard;
