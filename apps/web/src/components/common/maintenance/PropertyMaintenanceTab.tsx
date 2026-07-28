import MaintenanceListView from '@/components/common/maintenance/MaintenanceListView';

interface PropertyMaintenanceTabProps {
  propertyId: string;
  /** `/landlord` o `/agency`, según el rol de quien esté viendo el inmueble. */
  basePath: string;
}

/** Tab "Mantenimiento" del detalle de inmueble (sección 8.2/8.4, Bloque 10): reportes de este inmueble. */
function PropertyMaintenanceTab({
  propertyId,
  basePath,
}: PropertyMaintenanceTabProps): JSX.Element {
  return <MaintenanceListView basePath={basePath} propertyId={propertyId} />;
}

export default PropertyMaintenanceTab;
