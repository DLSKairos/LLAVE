interface FormErrorProps {
  message: string | null;
}

/** Mensaje de error inline para formularios, alimentado por `getApiErrorMessage`. */
function FormError({ message }: FormErrorProps): JSX.Element | null {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {message}
    </p>
  );
}

export default FormError;
