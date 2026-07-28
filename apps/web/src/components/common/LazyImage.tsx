import { ImageOff } from 'lucide-react';
import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface LazyImageProps extends Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'onError' | 'loading' | 'decoding' | 'src'
> {
  src: string;
  alt: string;
  /** Clases del contenedor (tamaño, bordes, `overflow-hidden`). El `<img>` siempre llena el contenedor. */
  wrapperClassName?: string;
}

/**
 * `<img>` con carga diferida nativa (`loading="lazy"` + `decoding="async"`,
 * Bloque 14, punto 4): mientras carga muestra un fondo gris pulsante y, si
 * la URL falla (p.ej. una URL firmada de Supabase Storage ya expirada,
 * sección 9.2), cae a un ícono de imagen rota en vez de un ícono roto del
 * navegador. Reutilizado en listas y galerías de fotos de inmuebles,
 * mantenimiento, recibos de servicios e inventario.
 */
function LazyImage({
  src,
  alt,
  className,
  wrapperClassName,
  ...props
}: LazyImageProps): JSX.Element {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  if (status === 'error') {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-muted text-muted-foreground',
          wrapperClassName,
        )}
      >
        <ImageOff className="size-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'overflow-hidden bg-muted',
        status === 'loading' && 'animate-pulse',
        wrapperClassName,
      )}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={cn(
          'transition-opacity duration-200',
          status === 'loading' && 'opacity-0',
          className,
        )}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        {...props}
      />
    </div>
  );
}

export default LazyImage;
