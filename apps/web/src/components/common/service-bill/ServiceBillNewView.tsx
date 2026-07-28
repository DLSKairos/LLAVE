import type { ServiceType } from '@llave/shared';
import { useReducer, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import WizardStepper from '@/components/common/WizardStepper';
import PhotoUploadStep from '@/components/common/service-bill/wizard/PhotoUploadStep';
import PropertySelectStep from '@/components/common/service-bill/wizard/PropertySelectStep';
import ServiceTypeStep from '@/components/common/service-bill/wizard/ServiceTypeStep';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { getApiErrorMessage } from '@/lib/api';
import { useCreateServiceBill } from '@/services/service-bill.service';

const STEP_LABELS = ['Inmueble', 'Tipo de servicio', 'Foto del recibo'];

interface WizardState {
  step: number;
  propertyId: string | undefined;
  serviceType: ServiceType | undefined;
}

type WizardAction =
  | { type: 'SET_PROPERTY'; payload: string }
  | { type: 'SET_SERVICE_TYPE'; payload: ServiceType }
  | { type: 'GO_TO_STEP'; payload: number };

function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'SET_PROPERTY':
      return { ...state, propertyId: action.payload, step: 2 };
    case 'SET_SERVICE_TYPE':
      return { ...state, serviceType: action.payload, step: 3 };
    case 'GO_TO_STEP':
      return { ...state, step: action.payload };
    default:
      return state;
  }
}

interface ServiceBillNewViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté subiendo el recibo. */
  basePath: string;
}

/**
 * `/landlord/service-bills/new` y `/agency/service-bills/new` (sección 8.2,
 * Bloque 9): wizard de 3 pasos (inmueble, tipo de servicio, foto). Al
 * enviarse, el backend crea el recibo y dispara el análisis de IA
 * (`POST /api/service-bills`); la pantalla redirige al detalle del recibo
 * recién creado, donde se revisa/corrige el análisis y se configura la
 * división (mismo componente que `/landlord/service-bills/:id`, para no
 * duplicar esa lógica).
 */
function ServiceBillNewView({ basePath }: ServiceBillNewViewProps): JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [state, dispatch] = useReducer(wizardReducer, {
    step: 1,
    propertyId: searchParams.get('propertyId') ?? undefined,
    serviceType: undefined,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createServiceBillMutation = useCreateServiceBill();

  const handleSubmit = async (photo: File): Promise<void> => {
    if (!state.propertyId || !state.serviceType) return;

    setErrorMessage(null);
    try {
      const bill = await createServiceBillMutation.mutateAsync({
        dto: { propertyId: state.propertyId, serviceType: state.serviceType },
        photo,
      });
      navigate(`${basePath}/service-bills/${bill.id}`);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos subir el recibo. Intenta de nuevo.'));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Subir recibo de servicio</h1>
        <p className="text-sm text-muted-foreground">
          Sube la foto de un recibo y la IA extrae la empresa, el monto, la fecha y el período por
          ti.
        </p>
      </div>

      <WizardStepper currentStep={state.step} steps={STEP_LABELS} />

      <Card>
        <CardHeader>
          <CardTitle>{STEP_LABELS[state.step - 1]}</CardTitle>
        </CardHeader>
        <CardContent>
          {state.step === 1 && (
            <PropertySelectStep
              defaultValue={state.propertyId}
              onNext={(propertyId) => dispatch({ type: 'SET_PROPERTY', payload: propertyId })}
            />
          )}
          {state.step === 2 && (
            <ServiceTypeStep
              defaultValue={state.serviceType}
              onBack={() => dispatch({ type: 'GO_TO_STEP', payload: 1 })}
              onNext={(serviceType) => dispatch({ type: 'SET_SERVICE_TYPE', payload: serviceType })}
            />
          )}
          {state.step === 3 && (
            <PhotoUploadStep
              defaultPhoto={undefined}
              isSubmitting={createServiceBillMutation.isPending}
              errorMessage={errorMessage}
              onBack={() => dispatch({ type: 'GO_TO_STEP', payload: 2 })}
              onSubmit={(photo) => void handleSubmit(photo)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default ServiceBillNewView;
