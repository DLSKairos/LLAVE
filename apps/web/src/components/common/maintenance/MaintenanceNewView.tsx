import {
  CONTRACT_STATUS,
  USER_ROLE,
  type ContractStatus,
  type MaintenanceUrgency,
} from '@llave/shared';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import FormError from '@/components/common/FormError';
import MaintenancePhotosField from '@/components/common/maintenance/MaintenancePhotosField';
import MaintenanceUrgencySelector from '@/components/common/maintenance/MaintenanceUrgencySelector';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { getApiErrorMessage } from '@/lib/api';
import { MIN_MAINTENANCE_PHOTOS } from '@/lib/maintenance-photo.constants';
import { useContracts } from '@/services/contract.service';
import { useCreateMaintenanceRequest } from '@/services/maintenance.service';
import { useProperties } from '@/services/property.service';
import { useAuthStore } from '@/stores/auth.store';

const MIN_DESCRIPTION_LENGTH = 10;
const MAX_PROPERTIES_LOOKUP = 200;
const MAX_CONTRACTS_LOOKUP = 50;
const BILLABLE_STATUSES: readonly ContractStatus[] = [
  CONTRACT_STATUS.ACTIVE,
  CONTRACT_STATUS.EXPIRING_SOON,
];

interface MaintenanceNewViewProps {
  /** `/landlord`, `/tenant` o `/agency`, según el rol de quien reporte el daño. */
  basePath: string;
}

/**
 * `/tenant/maintenance/new`, `/landlord/maintenance/new` y
 * `/agency/maintenance/new` (sección 8.3, Bloque 10): fotos del daño (1 a
 * 5), descripción y urgencia inicial. Al enviar, el backend analiza el daño
 * con IA de forma síncrona (sección 9.3) — la pantalla muestra
 * "Analizando con IA..." mientras espera y redirige al detalle recién
 * creado. El arrendatario reporta sobre su inmueble activo (resuelto
 * automáticamente, sin selector); landlord/agencia eligen el inmueble
 * (recibido por query param desde la tab del inmueble, o mediante un
 * selector si entran directo a la lista general).
 */
function MaintenanceNewView({ basePath }: MaintenanceNewViewProps): JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const isTenant = user?.role === USER_ROLE.TENANT;

  const [selectedPropertyId, setSelectedPropertyId] = useState<string | undefined>(
    searchParams.get('propertyId') ?? undefined,
  );
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<MaintenanceUrgency | undefined>(undefined);
  const [photos, setPhotos] = useState<File[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: contractsData, isLoading: isLoadingContracts } = useContracts({
    limit: MAX_CONTRACTS_LOOKUP,
  });
  const tenantContract = isTenant
    ? contractsData?.items.find((item) => BILLABLE_STATUSES.includes(item.status))
    : undefined;

  const { data: propertiesData, isLoading: isLoadingProperties } = useProperties(
    isTenant ? { limit: 1 } : { limit: MAX_PROPERTIES_LOOKUP },
  );
  const properties = propertiesData?.items ?? [];

  const propertyId = isTenant ? tenantContract?.propertyId : selectedPropertyId;

  const createMutation = useCreateMaintenanceRequest();

  const isDescriptionValid = description.trim().length >= MIN_DESCRIPTION_LENGTH;
  const canSubmit =
    Boolean(propertyId) &&
    isDescriptionValid &&
    Boolean(urgency) &&
    photos.length >= MIN_MAINTENANCE_PHOTOS;

  const handleSubmit = async (): Promise<void> => {
    if (!propertyId || !urgency || !canSubmit) return;

    setErrorMessage(null);
    try {
      const request = await createMutation.mutateAsync({
        dto: { propertyId, description: description.trim(), urgencyReported: urgency },
        photos,
      });
      navigate(`${basePath}/maintenance/${request.id}`);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'No pudimos crear el reporte. Intenta de nuevo.'));
    }
  };

  if (isTenant && !isLoadingContracts && !tenantContract) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-xl font-semibold">Reportar daño</h1>
        </div>
        <p className="rounded-md border border-dashed p-6 text-sm text-muted-foreground">
          No encontramos un inmueble activo asociado a tu cuenta. Contacta a tu arrendador si crees
          que esto es un error.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Reportar daño</h1>
        <p className="text-sm text-muted-foreground">
          Cuéntanos qué pasó y adjunta fotos: la IA analiza el daño automáticamente para sugerir
          causa, urgencia y soluciones.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detalles del daño</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <FormError message={errorMessage} />

          {!isTenant && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="maintenance-new-property">Inmueble</Label>
              <Select
                value={selectedPropertyId ?? ''}
                onValueChange={setSelectedPropertyId}
                disabled={isLoadingProperties}
              >
                <SelectTrigger id="maintenance-new-property">
                  <SelectValue
                    placeholder={
                      isLoadingProperties ? 'Cargando inmuebles...' : 'Selecciona un inmueble'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {properties.map((property) => (
                    <SelectItem key={property.id} value={property.id}>
                      {property.name} — {property.city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="maintenance-new-description">Descripción del daño</Label>
            <Textarea
              id="maintenance-new-description"
              placeholder="Describe qué pasó, dónde está el daño y desde cuándo lo notaste..."
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Mínimo {MIN_DESCRIPTION_LENGTH} caracteres.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Fotos del daño</Label>
            <MaintenancePhotosField photos={photos} onChange={setPhotos} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Urgencia inicial</Label>
            <MaintenanceUrgencySelector value={urgency} onChange={setUrgency} />
          </div>

          <Button
            type="button"
            size="lg"
            className="sm:self-start"
            disabled={!canSubmit || createMutation.isPending}
            onClick={() => void handleSubmit()}
          >
            {createMutation.isPending ? 'Analizando con IA...' : 'Reportar daño'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default MaintenanceNewView;
