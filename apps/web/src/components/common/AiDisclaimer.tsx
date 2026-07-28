import { AlertTriangle } from 'lucide-react';

/**
 * Disclaimer obligatorio en todo análisis generado por IA mostrado al
 * usuario (regla absoluta #8 del documento maestro). Reutilizado por el
 * análisis de recibos de servicios (Bloque 9) y, más adelante, por el
 * análisis de mantenimiento (Bloque 10).
 */
function AiDisclaimer(): JSX.Element {
  return (
    <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      Este análisis fue generado por inteligencia artificial y puede contener errores. Verifica los
      datos antes de continuar.
    </p>
  );
}

export default AiDisclaimer;
