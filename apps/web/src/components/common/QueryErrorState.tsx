import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface QueryErrorStateProps {
  /** Mensaje amigable, específico de lo que falló (p.ej. "No pudimos cargar tus inmuebles."). */
  message: string;
  /**
   * Llama a `refetch()` de la query fallida. Si no se define, se muestra
   * solo el mensaje (p.ej. cuando reintentar no depende de una sola query).
   */
  onRetry?: () => void;
  retryLabel?: string;
}

/**
 * Estado de error genérico para queries de React Query (Bloque 14, punto 6):
 * mensaje + botón "Reintentar" que dispara `refetch()`. Reemplaza los
 * bloques de error inline (mismo mensaje sin acción) repetidos en las
 * páginas principales de cada rol.
 */
function QueryErrorState({
  message,
  onRetry,
  retryLabel = 'Reintentar',
}: QueryErrorStateProps): JSX.Element {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-6 text-center"
    >
      <p className="text-sm text-destructive">{message}</p>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RotateCw className="size-4" aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export default QueryErrorState;
