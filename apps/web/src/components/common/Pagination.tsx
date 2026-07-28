import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Sustantivo en plural para el conteo total, p.ej. "inmuebles" o "eventos". */
  itemsLabel?: string;
}

/** Paginación simple (anterior/siguiente) reutilizada en listados paginados. */
function Pagination({
  page,
  limit,
  total,
  onPageChange,
  itemsLabel = 'resultados',
}: PaginationProps): JSX.Element | null {
  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-4 border-t px-1 pt-4">
      <p className="text-sm text-muted-foreground">
        Página {page} de {totalPages} · {total} {itemsLabel}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Anterior
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Siguiente
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export default Pagination;
