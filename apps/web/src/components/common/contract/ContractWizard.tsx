import {
  PROPERTY_STATUS,
  type Contract,
  type ContractConditionsStepInput,
  type UserPublic,
} from '@llave/shared';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import WizardStepper from '@/components/common/WizardStepper';
import ContractConditionsStep from '@/components/common/contract/wizard/ContractConditionsStep';
import ContractPreviewStep from '@/components/common/contract/wizard/ContractPreviewStep';
import ContractPropertyStep from '@/components/common/contract/wizard/ContractPropertyStep';
import ContractSendStep from '@/components/common/contract/wizard/ContractSendStep';
import ContractTenantStep from '@/components/common/contract/wizard/ContractTenantStep';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { getApiErrorMessage } from '@/lib/api';
import { useProperties } from '@/services/property.service';
import { useCreateContract, useSendContract, useUpdateContract } from '@/services/contract.service';

const STEP_LABELS = ['Inmueble', 'Arrendatario', 'Condiciones', 'Vista previa', 'Enviar'];

const EMPTY_CONDITIONS: ContractConditionsStepInput = {
  canon: 0,
  startDate: '',
  endDate: '',
  depositAmount: 0,
  depositRequired: true,
  specialConditions: '',
};

interface ContractWizardProps {
  /** `/landlord` o `/agency`, según el rol de quien esté creando el contrato. */
  basePath: string;
}

/**
 * Wizard de 5 pasos para crear un contrato (sección 8.2): inmueble,
 * arrendatario, condiciones, vista previa del texto generado por IA
 * (editable) y envío para firma. El contrato se crea (`POST /`) al pasar
 * del paso 3 al 4 — recién ahí existe un `contractId` sobre el que operar.
 */
function ContractWizard({ basePath }: ContractWizardProps): JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPropertyId = searchParams.get('propertyId') ?? undefined;

  const [step, setStep] = useState(1);
  const [propertyId, setPropertyId] = useState(preselectedPropertyId ?? '');
  const [tenant, setTenant] = useState<UserPublic | null>(null);
  const [conditions, setConditions] = useState<ContractConditionsStepInput>(EMPTY_CONDITIONS);
  const [contract, setContract] = useState<Contract | null>(null);
  const [contractText, setContractText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: propertiesData, isLoading: isLoadingProperties } = useProperties({ limit: 100 });
  const availableProperties = (propertiesData?.items ?? []).filter(
    (property) => property.status !== PROPERTY_STATUS.RENTED,
  );
  const selectedProperty = propertiesData?.items.find((property) => property.id === propertyId);

  const createContractMutation = useCreateContract();
  const updateContractMutation = useUpdateContract();
  const sendContractMutation = useSendContract();

  const handleConditionsNext = async (values: ContractConditionsStepInput): Promise<void> => {
    if (!tenant) return;
    setConditions(values);
    setErrorMessage(null);
    try {
      const created = await createContractMutation.mutateAsync({
        propertyId,
        tenantId: tenant.id,
        canon: values.canon,
        startDate: new Date(values.startDate).toISOString(),
        endDate: new Date(values.endDate).toISOString(),
        depositAmount: values.depositRequired ? values.depositAmount : 0,
        depositRequired: values.depositRequired,
        specialConditions: values.specialConditions || undefined,
      });
      setContract(created);
      setContractText(created.contractText ?? '');
      setStep(4);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos crear el contrato. Intenta de nuevo.'));
    }
  };

  const handlePreviewNext = async (): Promise<void> => {
    if (!contract) return;
    setErrorMessage(null);

    if (contractText === contract.contractText) {
      setStep(5);
      return;
    }

    try {
      const updated = await updateContractMutation.mutateAsync({
        id: contract.id,
        dto: { contractText },
      });
      setContract(updated);
      setStep(5);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos guardar los cambios del contrato.'));
    }
  };

  const handleSend = async (): Promise<void> => {
    if (!contract) return;
    setErrorMessage(null);
    try {
      await sendContractMutation.mutateAsync(contract.id);
      toast.success('El contrato fue enviado al arrendatario para su firma.');
      navigate(`${basePath}/contracts/${contract.id}`);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos enviar el contrato. Intenta de nuevo.'),
      );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Crear contrato</h1>
        <p className="text-sm text-muted-foreground">
          Completa estos 5 pasos para generar y enviar un contrato de arrendamiento.
        </p>
      </div>

      <WizardStepper currentStep={step} steps={STEP_LABELS} />

      <Card>
        <CardHeader>
          <CardTitle>{STEP_LABELS[step - 1]}</CardTitle>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <ContractPropertyStep
              properties={availableProperties}
              isLoading={isLoadingProperties}
              defaultPropertyId={propertyId}
              basePath={basePath}
              onNext={(id) => {
                setPropertyId(id);
                setStep(2);
              }}
            />
          )}

          {step === 2 && (
            <ContractTenantStep
              initialTenant={tenant}
              onBack={() => setStep(1)}
              onNext={(nextTenant) => {
                setTenant(nextTenant);
                setStep(3);
              }}
            />
          )}

          {step === 3 && (
            <ContractConditionsStep
              defaultValues={conditions}
              isSubmitting={createContractMutation.isPending}
              onBack={() => setStep(2)}
              onNext={(values) => void handleConditionsNext(values)}
            />
          )}

          {step === 4 && (
            <ContractPreviewStep
              contractText={contractText}
              onTextChange={setContractText}
              isSaving={updateContractMutation.isPending}
              errorMessage={errorMessage}
              onBack={() => setStep(3)}
              onNext={() => void handlePreviewNext()}
            />
          )}

          {step === 5 && tenant && (
            <ContractSendStep
              property={selectedProperty}
              tenant={tenant}
              conditions={conditions}
              isSending={sendContractMutation.isPending}
              errorMessage={errorMessage}
              onBack={() => setStep(4)}
              onSend={() => void handleSend()}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default ContractWizard;
