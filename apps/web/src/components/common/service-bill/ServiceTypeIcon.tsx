import { SERVICE_TYPE, type ServiceType } from '@llave/shared';
import { Building2, Droplets, Flame, HelpCircle, Wifi, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const SERVICE_TYPE_ICON: Record<ServiceType, LucideIcon> = {
  [SERVICE_TYPE.WATER]: Droplets,
  [SERVICE_TYPE.ELECTRICITY]: Zap,
  [SERVICE_TYPE.GAS]: Flame,
  [SERVICE_TYPE.INTERNET]: Wifi,
  [SERVICE_TYPE.ADMINISTRATION]: Building2,
  [SERVICE_TYPE.OTHER]: HelpCircle,
};

interface ServiceTypeIconProps {
  type: ServiceType;
  className?: string;
}

/** Icono representativo de cada tipo de servicio público (agua/luz/gas/internet/administración). */
function ServiceTypeIcon({ type, className }: ServiceTypeIconProps): JSX.Element {
  const Icon = SERVICE_TYPE_ICON[type];
  return <Icon className={cn('size-4', className)} aria-hidden="true" />;
}

export default ServiceTypeIcon;
