import { zodResolver } from '@hookform/resolvers/zod';
import { inviteEmailSchema, type InviteEmailInput } from '@llave/shared';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import FormError from '@/components/common/FormError';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getApiErrorMessage } from '@/lib/api';

interface InviteByEmailDialogProps {
  /** Texto del botón que abre el modal. */
  triggerLabel: string;
  dialogTitle: string;
  dialogDescription: string;
  submitLabel: string;
  /** Debe lanzar (throw) si la invitación falla, para mostrar el error en el formulario. */
  onInvite: (email: string) => Promise<unknown>;
  successMessage: (email: string) => string;
}

/**
 * Modal genérico "Invitar por correo", reutilizado tanto para invitar
 * arrendatarios (dashboard del arrendador) como agentes (gestión de
 * agencia). Ambos flujos comparten la misma forma: un correo, un envío y
 * una confirmación por toast.
 */
function InviteByEmailDialog({
  triggerLabel,
  dialogTitle,
  dialogDescription,
  submitLabel,
  onInvite,
  successMessage,
}: InviteByEmailDialogProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteEmailInput>({
    resolver: zodResolver(inviteEmailSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      await onInvite(values.email);
      toast.success(successMessage(values.email));
      reset();
      setOpen(false);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No pudimos enviar la invitación. Intenta de nuevo.'),
      );
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          reset();
          setErrorMessage(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button">
          <UserPlus className="size-4" aria-hidden="true" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <FormError message={errorMessage} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="invite-email">Correo electrónico</Label>
            <Input
              id="invite-email"
              type="email"
              autoComplete="email"
              placeholder="correo@ejemplo.com"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
            {errors.email && (
              <span className="text-xs text-destructive">{errors.email.message}</span>
            )}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Enviando...' : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default InviteByEmailDialog;
