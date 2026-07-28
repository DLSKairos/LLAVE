import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { useHealthQuery } from '@/services/health.service';

function HomePage(): JSX.Element {
  const { data, isLoading, isError } = useHealthQuery();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>LLAVE</CardTitle>
          <CardDescription>Llave en mano, arriendo en paz.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {isLoading && 'Verificando conexión con el API...'}
            {isError && 'No se pudo conectar con el API todavía.'}
            {data && `API conectado — estado: ${data.status}`}
          </p>
          <Button asChild>
            <a href="/login">Iniciar sesión</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

export default HomePage;
