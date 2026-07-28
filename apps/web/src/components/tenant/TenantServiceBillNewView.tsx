import {
  CONTRACT_STATUS,
  SERVICE_TYPE_LABELS,
  type ContractStatus,
  type ServiceBillWithSplits,
  type ServiceType,
} from '@llave/shared';
import { CheckCircle2, Droplets, MapPin } from 'lucide-react';
import { useReducer, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import ServiceBillAnalysisPanel from '@/components/common/service-bill/ServiceBillAnalysisPanel';
import ServiceTypeStep from '@/components/common/service-bill/wizard/ServiceTypeStep';
import PhotoUploadStep from '@/components/common/service-bill/wizard/PhotoUploadStep';
import WizardStepper from '@/components/common/WizardStepper';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { getApiErrorMessage } from '@/lib/api';
import { useContracts } from '@/services/contract.service';
import { useProperty } from '@/services/property.service';
import { useCreateServiceBill } from '@/services/service-bill.service';

const STEP_LABELS = ['Tipo de servicio', 'Foto del recibo', 'Resultado'];
const BILLABLE_STATUSES: readonly ContractStatus[] = [
  CONTRACT_STATUS.ACTIVE,
  CONTRACT_STATUS.EXPIRING_SOON,
];
const MAX_CONTRACTS_LOOKUP = 50;

interface WizardState {
  step: number;
  serviceType: ServiceType | undefined;
  bill: ServiceBillWithSplits | undefined;
}

type WizardAction =
  | { type: 'SET_SERVICE_TYPE'; payload: ServiceType }
  | { type: 'SET_BILL'; payload: ServiceBillWithSplits }
  | { type: 'GO_TO_STEP'; payload: number };

function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'SET_SERVICE_TYPE':
      return { ...state, serviceType: action.payload, step: 2 };
    case 'SET_BILL':
      return { ...state, bill: action.payload, step: 3 };
    case 'GO_TO_STEP':
      return { ...state, step: action.payload };
    default:
      return state;
  }
}

/**
 * `/tenant/service-bills/new` (sección 8.3, Bloque 9): versión simplificada
 * del flujo del arrendador — el inmueble es siempre el de su contrato
 * activo, sin sección de división ni notificación (eso es exclusivo del
 * arrendador/staff, ver `ServiceBillSplitPanel`).
 */
function TenantServiceBillNewView(): JSX.Element {
  const { data: contractsData, isLoading: isLoadingContracts } = useContracts({
    limit: MAX_CONTRACTS_LOOKUP,
  });
  const contract = contractsData?.items.find((item) => BILLABLE_STATUSES.includes(item.status));
  const { data: property, isLoading: isLoadingProperty } = useProperty(contract?.propertyId);

  const [state, dispatch] = useReducer(wizardReducer, {
    step: 1,
    serviceType: undefined,
    bill: undefined,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createServiceBillMutation = useCreateServiceBill();

  if (isLoadingContracts || (Boolean(contract) && isLoadingProperty)) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando tu contrato"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (!contract || !property) {
    return (
      <EmptyState
        icon={<Droplets className="size-6" aria-hidden="true" />}
        title="No tienes un contrato activo"
        description="Necesitas un contrato activo sobre un inmueble para poder subir un recibo de servicio."
      />
    );
  }

  const handleSubmit = async (photo: File): Promise<void> => {
    if (!state.serviceType) return;

    setErrorMessage(null);
    try {
      const bill = await createServiceBillMutation.mutateAsync({
        dto: { propertyId: contract.propertyId, serviceType: state.serviceType },
        photo,
      });
      dispatch({ type: 'SET_BILL', payload: bill });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos subir el recibo. Intenta de nuevo.'));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Subir recibo de servicio</h1>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          {property.name} — {property.address}, {property.city}
        </p>
      </div>

      <WizardStepper currentStep={state.step} steps={STEP_LABELS} />

      {state.step < 3 && (
        <Card>
          <CardHeader>
            <CardTitle>{STEP_LABELS[state.step - 1]}</CardTitle>
          </CardHeader>
          <CardContent>
            {state.step === 1 && (
              <ServiceTypeStep
                defaultValue={state.serviceType}
                onNext={(serviceType) =>
                  dispatch({ type: 'SET_SERVICE_TYPE', payload: serviceType })
                }
              />
            )}
            {state.step === 2 && (
              <PhotoUploadStep
                defaultPhoto={undefined}
                isSubmitting={createServiceBillMutation.isPending}
                errorMessage={errorMessage}
                onBack={() => dispatch({ type: 'GO_TO_STEP', payload: 1 })}
                onSubmit={(photo) => void handleSubmit(photo)}
              />
            )}
          </CardContent>
        </Card>
      )}

      {state.step === 3 && state.bill && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            Subimos tu recibo de {SERVICE_TYPE_LABELS[state.bill.serviceType]} y lo analizamos con
            IA.
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Revisa el análisis</CardTitle>
            </CardHeader>
            <CardContent>
              <ServiceBillAnalysisPanel bill={state.bill} />
            </CardContent>
          </Card>

          <Button asChild variant="outline" className="sm:self-start">
            <Link to="/tenant/service-bills">Ver mis servicios</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

export default TenantServiceBillNewView;
