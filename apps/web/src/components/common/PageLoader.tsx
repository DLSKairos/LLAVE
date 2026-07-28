/**
 * Spinner de página completa usado como `fallback` de `Suspense` (Bloque 14,
 * punto 1: code-splitting por rutas) y como pantalla de arranque mientras
 * `useAuthBootstrap` resuelve la sesión (`App.tsx`). Mismo spinner que ya se
 * usaba de forma inline en ambos lugares, ahora centralizado para no
 * duplicar el marcado.
 */
function PageLoader(): JSX.Element {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div
        role="status"
        aria-label="Cargando"
        className="size-8 animate-spin rounded-full border-4 border-muted border-t-primary"
      />
    </div>
  );
}

export default PageLoader;
