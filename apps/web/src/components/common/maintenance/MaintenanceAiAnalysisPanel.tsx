import { formatCurrency, type MaintenanceRequest } from '@llave/shared';
import { Wrench } from 'lucide-react';
import AiDisclaimer from '@/components/common/AiDisclaimer';
import MaintenanceResponsibilityBadge from '@/components/common/maintenance/MaintenanceResponsibilityBadge';
import MaintenanceUrgencyBadge from '@/components/common/maintenance/MaintenanceUrgencyBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

interface MaintenanceAiAnalysisPanelProps {
  request: MaintenanceRequest;
}

/**
 * Análisis de la IA sobre el daño reportado (sección 8.2/8.3, Bloque 10):
 * diagnóstico, urgencia ajustada con su razón, causa posible, responsabilidad
 * sugerida, técnico recomendado y hasta 3 soluciones con rango de costos.
 * El disclaimer de IA (regla absoluta #8) siempre se muestra, incluso si el
 * análisis no está disponible.
 */
function MaintenanceAiAnalysisPanel({ request }: MaintenanceAiAnalysisPanelProps): JSX.Element {
  const hasAnalysis = request.aiAnalyzedAt !== null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Análisis de la IA</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {hasAnalysis ? (
          <>
            {request.aiDiagnosis && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Diagnóstico</p>
                <p className="text-sm">{request.aiDiagnosis}</p>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {request.aiUrgencyAdjusted && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Urgencia ajustada</p>
                  <div className="mt-1 flex items-center gap-2">
                    <MaintenanceUrgencyBadge urgency={request.aiUrgencyAdjusted} />
                  </div>
                  {request.aiUrgencyReason && (
                    <p className="mt-1 text-sm text-muted-foreground">{request.aiUrgencyReason}</p>
                  )}
                </div>
              )}

              {request.aiResponsibility && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Responsabilidad sugerida
                  </p>
                  <div className="mt-1">
                    <MaintenanceResponsibilityBadge responsibility={request.aiResponsibility} />
                  </div>
                </div>
              )}
            </div>

            {request.aiPossibleCause && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Causa posible</p>
                <p className="text-sm">{request.aiPossibleCause}</p>
              </div>
            )}

            {request.aiTechnicianType && (
              <div className="flex items-center gap-2 text-sm">
                <Wrench className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>
                  Técnico recomendado:{' '}
                  <span className="font-medium">{request.aiTechnicianType}</span>
                </span>
              </div>
            )}

            {request.aiSolutions && request.aiSolutions.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  Soluciones sugeridas
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {request.aiSolutions.slice(0, 3).map((solution, index) => (
                    <div
                      key={index}
                      className="flex flex-col gap-1 rounded-lg border bg-muted/40 p-3"
                    >
                      <p className="text-sm font-medium">{solution.description}</p>
                      <p className="text-xs capitalize text-muted-foreground">
                        Complejidad: {solution.complexity}
                      </p>
                      <p className="text-sm font-semibold">
                        {formatCurrency(solution.costMin)} – {formatCurrency(solution.costMax)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            El análisis IA no está disponible para este reporte.
          </p>
        )}

        <AiDisclaimer />
      </CardContent>
    </Card>
  );
}

export default MaintenanceAiAnalysisPanel;
