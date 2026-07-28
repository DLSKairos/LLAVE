import { PROPERTY_TYPE_LABELS } from '@llave/shared';
import { MapPin, Pencil, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/AlertDialog';
import { Button } from '@/components/ui/Button';
import PropertyContractTab from '@/components/common/contract/PropertyContractTab';
import PropertyMaintenanceTab from '@/components/common/maintenance/PropertyMaintenanceTab';
import PropertyPaymentsTab from '@/components/common/payment/PropertyPaymentsTab';
import PropertyGallery from '@/components/common/property/PropertyGallery';
import PropertyInventoryTab from '@/components/common/property/PropertyInventoryTab';
import PropertyStatusBadge from '@/components/common/property/PropertyStatusBadge';
import PropertyTimelineTab from '@/components/common/property/PropertyTimelineTab';
import PropertyServiceBillsTab from '@/components/common/service-bill/PropertyServiceBillsTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { getApiErrorMessage } from '@/lib/api';
import { useDeleteProperty, useProperty } from '@/services/property.service';

interface PropertyDetailViewProps {
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el inmueble. */
  basePath: string;
}

/**
 * Detalle de un inmueble (sección 8.2 y 8.4): galería, datos generales y
 * tabs. Solo "Línea de tiempo" tiene módulo funcional en el Bloque 4; el
 * resto muestra un placeholder hasta que se construyan sus bloques.
 */
function PropertyDetailView({ basePath }: PropertyDetailViewProps): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: property, isLoading, isError } = useProperty(id);
  const deletePropertyMutation = useDeleteProperty();

  const handleDelete = async (): Promise<void> => {
    if (!id) return;
    try {
      await deletePropertyMutation.mutateAsync(id);
      toast.success('El inmueble fue eliminado.');
      navigate(`${basePath}/properties`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos eliminar el inmueble.'));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div
          role="status"
          aria-label="Cargando inmueble"
          className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
        />
      </div>
    );
  }

  if (isError || !property) {
    return (
      <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        No pudimos cargar este inmueble. Puede que no exista o no tengas acceso a él.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold">{property.name}</h1>
            <PropertyStatusBadge status={property.status} />
          </div>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {property.address}, {property.city}
          </p>
          <p className="text-sm text-muted-foreground">{PROPERTY_TYPE_LABELS[property.type]}</p>
        </div>

        <div className="flex shrink-0 gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={`${basePath}/properties/${property.id}/edit`}>
              <Pencil className="size-4" aria-hidden="true" />
              Editar
            </Link>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Trash2 className="size-4 text-destructive" aria-hidden="true" />
                Eliminar
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Eliminar "{property.name}"?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta acción no se puede deshacer. Si el inmueble tiene contratos activos, no
                  podrás eliminarlo hasta terminarlos o cancelarlos.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => void handleDelete()}
                  disabled={deletePropertyMutation.isPending}
                >
                  {deletePropertyMutation.isPending ? 'Eliminando...' : 'Sí, eliminar'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <PropertyGallery photos={property.photos} propertyName={property.name} />

      <Tabs defaultValue="contract">
        <TabsList>
          <TabsTrigger value="contract">Contrato</TabsTrigger>
          <TabsTrigger value="payments">Pagos</TabsTrigger>
          <TabsTrigger value="inventory">Inventario</TabsTrigger>
          <TabsTrigger value="services">Servicios</TabsTrigger>
          <TabsTrigger value="maintenance">Mantenimiento</TabsTrigger>
          <TabsTrigger value="timeline">Línea de tiempo</TabsTrigger>
        </TabsList>

        <TabsContent value="contract">
          <PropertyContractTab propertyId={property.id} basePath={basePath} />
        </TabsContent>
        <TabsContent value="payments">
          <PropertyPaymentsTab propertyId={property.id} />
        </TabsContent>
        <TabsContent value="inventory">
          <PropertyInventoryTab propertyId={property.id} basePath={basePath} />
        </TabsContent>
        <TabsContent value="services">
          <PropertyServiceBillsTab propertyId={property.id} basePath={basePath} />
        </TabsContent>
        <TabsContent value="maintenance">
          <PropertyMaintenanceTab propertyId={property.id} basePath={basePath} />
        </TabsContent>
        <TabsContent value="timeline">
          <PropertyTimelineTab propertyId={property.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default PropertyDetailView;
