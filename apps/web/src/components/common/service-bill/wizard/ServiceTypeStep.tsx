import { SERVICE_TYPE, SERVICE_TYPE_LABELS, type ServiceType } from '@llave/shared';
import { useState } from 'react';
import ServiceTypeIcon from '@/components/common/service-bill/ServiceTypeIcon';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import { cn } from '@/lib/utils';

interface ServiceTypeStepProps {
  defaultValue: ServiceType | undefined;
  /** Omitido cuando este es el primer paso del flujo (p.ej. la versión simplificada del arrendatario). */
  onBack?: () => void;
  onNext: (serviceType: ServiceType) => void;
}

/** Paso 2 del flujo de subida de recibo: tipo de servicio (agua, luz, gas, internet, administración, otro). */
function ServiceTypeStep({ defaultValue, onBack, onNext }: ServiceTypeStepProps): JSX.Element {
  const [serviceType, setServiceType] = useState<ServiceType | undefined>(defaultValue);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label id="service-type-label">Tipo de servicio</Label>
        <div
          role="radiogroup"
          aria-labelledby="service-type-label"
          className="grid gap-2 sm:grid-cols-3"
        >
          {Object.values(SERVICE_TYPE).map((type) => (
            <button
              key={type}
              type="button"
              role="radio"
              onClick={() => setServiceType(type)}
              aria-checked={serviceType === type}
              className={cn(
                'flex flex-col items-center gap-2 rounded-lg border p-4 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                serviceType === type
                  ? 'border-primary bg-primary/5'
                  : 'border-input hover:bg-accent/50',
              )}
            >
              <ServiceTypeIcon type={type} className="size-5" />
              <span className="text-sm font-medium">{SERVICE_TYPE_LABELS[type]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        {onBack && (
          <Button type="button" variant="outline" onClick={onBack}>
            Atrás
          </Button>
        )}
        <Button
          type="button"
          disabled={!serviceType}
          onClick={() => serviceType && onNext(serviceType)}
        >
          Siguiente
        </Button>
      </div>
    </div>
  );
}

export default ServiceTypeStep;
