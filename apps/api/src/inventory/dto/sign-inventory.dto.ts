import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude, IsString, Matches, ValidateNested } from 'class-validator';

class GpsCoordinatesDto {
  @IsLatitude({ message: 'La latitud del GPS no es válida' })
  lat!: number;

  @IsLongitude({ message: 'La longitud del GPS no es válida' })
  lng!: number;
}

/**
 * Fix de seguridad (auditoría LFI/path traversal vía SVG de firma): mismo
 * criterio que `SignContractDto` — se rechaza `<image>`, `<use>`,
 * `<foreignObject>`, `<script>` y cualquier `href`/`xlink:href` que no sea
 * `data:image/...`, para evitar que `svg-to-pdfkit` termine leyendo un
 * archivo arbitrario del servidor vía `fs.readFileSync` al renderizar la
 * firma en el PDF.
 */
const SAFE_SIGNATURE_SVG_REGEX =
  /^<svg(?![\s\S]*<(image|use|foreignObject|script)\b)(?![\s\S]*(xlink:)?href\s*=\s*["'](?!data:image\/))[\s\S]*<\/svg>$/i;

/** POST /api/inventory/:id/sign — firma biométrica (SVG del Signature Pad + GPS), mismo patrón que `SignContractDto`. */
export class SignInventoryDto {
  @IsString({ message: 'La firma es requerida' })
  @Matches(SAFE_SIGNATURE_SVG_REGEX, {
    message: 'La firma debe ser un SVG de trazos, sin imágenes ni referencias externas',
  })
  signatureSvg!: string;

  @ValidateNested()
  @Type(() => GpsCoordinatesDto)
  gps!: GpsCoordinatesDto;
}
