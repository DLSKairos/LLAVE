import { Sparkles } from 'lucide-react';

interface ComingSoonPanelProps {
  description?: string;
}

/** Placeholder para los tabs del detalle de inmueble que aún no tienen módulo implementado. */
function ComingSoonPanel({
  description = 'Estamos construyendo esta funcionalidad. Vuelve pronto.',
}: ComingSoonPanelProps): JSX.Element {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-14 text-center">
      <Sparkles className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">Disponible próximamente</p>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

export default ComingSoonPanel;
