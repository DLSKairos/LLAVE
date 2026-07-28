import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import PageLoader from '@/components/common/PageLoader';
import { useAuthBootstrap } from '@/hooks/useAuthBootstrap';
import { router } from '@/router';

function App(): JSX.Element {
  const isBootstrapping = useAuthBootstrap();

  if (isBootstrapping) {
    return <PageLoader />;
  }

  // `Suspense` cubre todas las páginas cargadas con `React.lazy` en
  // `router.tsx` (Bloque 14, punto 1): mientras se descarga el chunk de la
  // ruta destino se muestra el mismo spinner de página completa que ya se
  // usaba para el arranque de la sesión.
  return (
    <Suspense fallback={<PageLoader />}>
      <RouterProvider router={router} />
    </Suspense>
  );
}

export default App;
