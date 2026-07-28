import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude, IsString, Matches, ValidateNested } from 'class-validator';

class GpsCoordinatesDto {
  @IsLatitude({ message: 'La latitud del GPS no es válida' })
  lat!: number;

  @IsLongitude({ message: 'La longitud del GPS no es válida' })
  lng!: number;
}

/**
 * Fix de seguridad (auditoría LFI/path traversal vía SVG de firma): además
 * de exigir la envoltura `<svg>...</svg>`, la firma NO puede contener
 * `<image>`, `<use>`, `<foreignObject>` ni `<script>`, ni ningún atributo
 * `href`/`xlink:href` que no apunte a un `data:image/...` embebido. Sin
 * esto, `svg-to-pdfkit` (ver `ContractPdfService.renderSignatureBlock`)
 * pasaría el valor de `href` directo a `pdfkit`'s `doc.openImage()`, que
 * termina en `fs.readFileSync(href)` — un `<image href="/etc/passwd">` (o
 * cualquier ruta del servidor) filtraría archivos arbitrarios. El
 * Signature Pad (`signaturePad.toSVG()`) solo genera `<path>`/`<polyline>`
 * con atributos de estilo, así que esta restricción no rompe el uso
 * legítimo.
 */
const SAFE_SIGNATURE_SVG_REGEX =
  /^<svg(?![\s\S]*<(image|use|foreignObject|script)\b)(?![\s\S]*(xlink:)?href\s*=\s*["'](?!data:image\/))[\s\S]*<\/svg>$/i;

/** POST /api/contracts/:id/sign — firma biométrica (SVG del Signature Pad + GPS). */
export class SignContractDto {
  @IsString({ message: 'La firma es requerida' })
  @Matches(SAFE_SIGNATURE_SVG_REGEX, {
    message: 'La firma debe ser un SVG de trazos, sin imágenes ni referencias externas',
  })
  signatureSvg!: string;

  @ValidateNested()
  @Type(() => GpsCoordinatesDto)
  gps!: GpsCoordinatesDto;
}
