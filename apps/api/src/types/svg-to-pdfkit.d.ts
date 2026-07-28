/**
 * `svg-to-pdfkit` no publica tipos propios ni un paquete `@types/*`. Se
 * declara aquí la firma mínima que usa `ContractPdfService` para renderizar
 * las firmas biométricas (SVG del Signature Pad) dentro del PDF del
 * contrato (sección 9.3 / Bloque 5).
 */
declare module 'svg-to-pdfkit' {
  import type PDFKit from 'pdfkit';

  interface SvgToPdfKitOptions {
    width?: number;
    height?: number;
    preserveAspectRatio?: string;
    assumePt?: boolean;
    /**
     * Fix de seguridad: intercepta cada `href`/`xlink:href` de un `<image>`
     * antes de que la librería lo pase a `doc.openImage()` (que termina en
     * `fs.readFileSync` para cualquier valor que no sea un data URI). Ver
     * `ContractPdfService.buildImageCallback`.
     */
    imageCallback?: (link: string) => string;
  }

  function SVGtoPDF(
    doc: PDFKit.PDFDocument,
    svg: string,
    x: number,
    y: number,
    options?: SvgToPdfKitOptions,
  ): PDFKit.PDFDocument;

  export = SVGtoPDF;
}
