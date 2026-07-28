import { CONTRACT_STATUS, formatDateLong, type ContractStatus } from '@llave/shared';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import StarRating from '@/components/common/StarRating';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import { getApiErrorMessage } from '@/lib/api';
import { useContractReview, useCreateReview } from '@/services/review.service';

const REVIEWABLE_STATUSES: readonly ContractStatus[] = [
  CONTRACT_STATUS.TERMINATED,
  CONTRACT_STATUS.EXPIRED,
];
const COMMENT_MAX_LENGTH = 1000;

interface ReviewContractDialogProps {
  contractId: string;
  contractStatus: ContractStatus;
}

interface ReviewFormState {
  paymentScore: number;
  careScore: number;
  communicationScore: number;
  comment: string;
}

const EMPTY_FORM: ReviewFormState = {
  paymentScore: 0,
  careScore: 0,
  communicationScore: 0,
  comment: '',
};

/**
 * Sección "Calificación del arrendatario" del detalle de contrato (sección
 * 8.2, Bloque 12): solo se renderiza cuando el contrato ya cerró
 * (`TERMINATED`/`EXPIRED`, `REVIEWABLE_CONTRACT_STATUSES` en el backend). Si
 * ya existe una reseña la muestra en modo lectura; si no, ofrece el dialog
 * para calificar al arrendatario en 3 dimensiones (pagos, cuidado del
 * inmueble, comunicación) más un comentario opcional.
 */
function ReviewContractDialog({
  contractId,
  contractStatus,
}: ReviewContractDialogProps): JSX.Element | null {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ReviewFormState>(EMPTY_FORM);

  const isReviewable = REVIEWABLE_STATUSES.includes(contractStatus);
  const { data: review, isLoading } = useContractReview(isReviewable ? contractId : undefined);
  const createReviewMutation = useCreateReview();

  if (!isReviewable) {
    return null;
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div
            role="status"
            aria-label="Cargando calificación"
            className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary"
          />
        </CardContent>
      </Card>
    );
  }

  const handleOpenChange = (nextOpen: boolean): void => {
    setOpen(nextOpen);
    if (nextOpen) {
      setForm(EMPTY_FORM);
    }
  };

  const isFormComplete = form.paymentScore > 0 && form.careScore > 0 && form.communicationScore > 0;

  const handleSubmit = async (): Promise<void> => {
    if (!isFormComplete) return;

    try {
      await createReviewMutation.mutateAsync({
        contractId,
        paymentScore: form.paymentScore,
        careScore: form.careScore,
        communicationScore: form.communicationScore,
        comment: form.comment.trim() || undefined,
      });
      setOpen(false);
      toast.success('Calificación registrada. Gracias por evaluar a tu arrendatario.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos registrar la calificación.'));
    }
  };

  if (review) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="size-4 text-primary" aria-hidden="true" />
            Calificación del arrendatario
          </CardTitle>
          <CardDescription>Registrada el {formatDateLong(review.createdAt)}.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ReviewDimensionRow label="Pagos puntuales" value={review.paymentScore} />
          <ReviewDimensionRow label="Cuidado del inmueble" value={review.careScore} />
          <ReviewDimensionRow label="Comunicación" value={review.communicationScore} />
          {review.comment && (
            <blockquote className="rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              &ldquo;{review.comment}&rdquo;
            </blockquote>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="size-4 text-primary" aria-hidden="true" />
          Calificación del arrendatario
        </CardTitle>
        <CardDescription>
          El contrato ya terminó: puedes calificar al arrendatario para dejar constancia de su
          historial de arriendo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline">
              <Star className="size-4" aria-hidden="true" />
              Calificar arrendatario
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Calificar arrendatario</DialogTitle>
              <DialogDescription>
                Tu calificación queda visible en el perfil verificado del arrendatario y le ayuda a
                otros arrendadores a conocer su historial.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-4">
              <ReviewScoreField
                label="Pagos puntuales"
                value={form.paymentScore}
                onChange={(paymentScore) => setForm((prev) => ({ ...prev, paymentScore }))}
              />
              <ReviewScoreField
                label="Cuidado del inmueble"
                value={form.careScore}
                onChange={(careScore) => setForm((prev) => ({ ...prev, careScore }))}
              />
              <ReviewScoreField
                label="Comunicación"
                value={form.communicationScore}
                onChange={(communicationScore) =>
                  setForm((prev) => ({ ...prev, communicationScore }))
                }
              />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="review-comment">Comentario (opcional)</Label>
                <Textarea
                  id="review-comment"
                  placeholder="Cuéntanos cómo fue la experiencia con este arrendatario..."
                  maxLength={COMMENT_MAX_LENGTH}
                  value={form.comment}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, comment: event.target.value }))
                  }
                />
                <p className="text-right text-xs text-muted-foreground">
                  {form.comment.length}/{COMMENT_MAX_LENGTH}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={!isFormComplete || createReviewMutation.isPending}
              >
                {createReviewMutation.isPending ? 'Guardando...' : 'Guardar calificación'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

interface ReviewScoreFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

function ReviewScoreField({ label, value, onChange }: ReviewScoreFieldProps): JSX.Element {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <StarRating value={value} onChange={onChange} label={label} size="lg" />
    </div>
  );
}

interface ReviewDimensionRowProps {
  label: string;
  value: number;
}

function ReviewDimensionRow({ label, value }: ReviewDimensionRowProps): JSX.Element {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <StarRating value={value} label={label} size="sm" />
    </div>
  );
}

export default ReviewContractDialog;
