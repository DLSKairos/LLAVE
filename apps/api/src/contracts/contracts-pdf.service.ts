import { Injectable } from '@nestjs/common';
import { Contract, Property, User } from '@prisma/client';
import { formatDateLong } from '@llave/shared';
import PDFDocument from 'pdfkit';
import SVGtoPDF from 'svg-to-pdfkit';

export interface ContractPdfInput {
  contract: Contract;
  property: Property;
  landlord: User;
  tenant: User;
}

interface GpsCoordinates {
  lat: number;
  lng: number;
}

const PAGE_MARGIN = 50;
const SIGNATURE_BOX_WIDTH = 240;
const SIGNATURE_BOX_HEIGHT = 100;

/**
 * Genera el PDF del contrato de arrendamiento con `pdfkit` (Bloque 5, paso
 * 3 del documento maestro): encabezado LLAVE, texto del contrato y una
 * página final de firmas con los SVG del Signature Pad renderizados vía
 * `svg-to-pdfkit` (opción elegida por ser la más simple y robusta para
 * insertar un SVG dentro de un documento pdfkit, en lugar de rasterizar la
 * firma a imagen del lado del cliente). El pie incluye el hash del
 * documento, las coordenadas GPS y los timestamps de cada firma.
 */
@Injectable()
export class ContractPdfService {
  async generate(input: ContractPdfInput): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'LETTER', margin: PAGE_MARGIN });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (error: Error) => reject(error));

      this.renderHeader(doc, input.property);
      this.renderContractText(doc, input.contract);
      this.renderSignaturesPage(doc, input);
      this.renderFooter(doc, input.contract);

      doc.end();
    });
  }

  private renderHeader(doc: PDFKit.PDFDocument, property: Property): void {
    doc.fontSize(22).fillColor('#111111').text('LLAVE', { align: 'center' });
    doc
      .fontSize(9)
      .fillColor('#666666')
      .text('Kairos · DLS Group SAS — "Llave en mano, arriendo en paz."', { align: 'center' });
    doc.moveDown(1.5);
    doc
      .fontSize(14)
      .fillColor('#111111')
      .text(`Contrato de arrendamiento — ${property.name}`, { align: 'center' });
    doc
      .fontSize(10)
      .fillColor('#444444')
      .text(`${property.address}, ${property.city}`, { align: 'center' });
    doc.moveDown(1.5);
    doc.fillColor('#000000');
  }

  private renderContractText(doc: PDFKit.PDFDocument, contract: Contract): void {
    doc
      .fontSize(11)
      .fillColor('#000000')
      .text(contract.contractText ?? '', {
        align: 'justify',
        lineGap: 4,
      });
  }

  private renderSignaturesPage(doc: PDFKit.PDFDocument, input: ContractPdfInput): void {
    doc.addPage();
    doc.fontSize(16).fillColor('#111111').text('Firmas', { align: 'center' });
    doc.moveDown(1.5);

    this.renderSignatureBlock(doc, {
      roleLabel: 'EL ARRENDADOR',
      name: input.landlord.name,
      signatureSvg: input.contract.landlordSignatureSvg,
      gps: this.parseGps(input.contract.landlordSignatureGps),
      signedAt: input.contract.landlordSignedAt,
    });

    doc.moveDown(2);

    this.renderSignatureBlock(doc, {
      roleLabel: 'EL ARRENDATARIO',
      name: input.tenant.name,
      signatureSvg: input.contract.tenantSignatureSvg,
      gps: this.parseGps(input.contract.tenantSignatureGps),
      signedAt: input.contract.tenantSignedAt,
    });
  }

  private renderSignatureBlock(
    doc: PDFKit.PDFDocument,
    params: {
      roleLabel: string;
      name: string;
      signatureSvg: string | null;
      gps: GpsCoordinates | null;
      signedAt: Date | null;
    },
  ): void {
    doc.fontSize(12).fillColor('#111111').text(`${params.roleLabel}: ${params.name}`);
    doc.moveDown(0.3);

    const boxStartY = doc.y;

    if (params.signatureSvg) {
      try {
        SVGtoPDF(doc, params.signatureSvg, PAGE_MARGIN, boxStartY, {
          width: SIGNATURE_BOX_WIDTH,
          height: SIGNATURE_BOX_HEIGHT,
          preserveAspectRatio: 'xMinYMin meet',
          // Defensa en profundidad (la barrera principal es la validación
          // de `SignContractDto.signatureSvg`): si por algún motivo llegara
          // un `<image href="...">` hasta aquí, este callback bloquea
          // cualquier referencia que no sea un data URI de imagen antes de
          // que `svg-to-pdfkit` la pase a `doc.openImage()` (que internamente
          // hace `fs.readFileSync(href)` para valores no-data-URI).
          imageCallback: this.sanitizeImageHref,
        });
      } catch {
        doc
          .fontSize(9)
          .fillColor('#cc0000')
          .text('No se pudo renderizar la firma registrada', PAGE_MARGIN, boxStartY);
      }
    } else {
      doc.fontSize(9).fillColor('#cc0000').text('Sin firma registrada', PAGE_MARGIN, boxStartY);
    }

    doc.y = boxStartY + SIGNATURE_BOX_HEIGHT + 8;
    doc.x = PAGE_MARGIN;

    doc
      .fontSize(9)
      .fillColor('#555555')
      .text(
        params.gps
          ? `Ubicación GPS de la firma: ${params.gps.lat.toFixed(6)}, ${params.gps.lng.toFixed(6)}`
          : 'Ubicación GPS de la firma: no disponible',
      );
    doc
      .fontSize(9)
      .fillColor('#555555')
      .text(
        params.signedAt
          ? `Firmado el ${formatDateLong(params.signedAt)} (${params.signedAt.toISOString()})`
          : 'Aún no ha firmado',
      );
    doc.fillColor('#000000');
  }

  private renderFooter(doc: PDFKit.PDFDocument, contract: Contract): void {
    doc.moveDown(2);
    doc
      .fontSize(8)
      .fillColor('#888888')
      .text(`Hash del documento (SHA-256): ${contract.documentHash ?? 'pendiente de activación'}`);
    doc.text(`PDF generado el ${new Date().toISOString()}`);
    doc.fillColor('#000000');
  }

  /**
   * Ver el comentario en `renderSignatureBlock` — defensa en profundidad
   * contra LFI vía `<image href="...">` dentro del SVG de la firma. Solo se
   * deja pasar un `data:image/...`; cualquier otro valor (ruta de archivo,
   * URL, etc.) se reemplaza por cadena vacía, lo que hace que
   * `doc.openImage('')` falle de forma controlada (ya capturado por
   * `svg-to-pdfkit` internamente) en lugar de leer un archivo del servidor.
   */
  private sanitizeImageHref(link: string): string {
    return link.startsWith('data:image/') ? link : '';
  }

  private parseGps(value: unknown): GpsCoordinates | null {
    if (
      value &&
      typeof value === 'object' &&
      'lat' in value &&
      'lng' in value &&
      typeof (value as Record<string, unknown>).lat === 'number' &&
      typeof (value as Record<string, unknown>).lng === 'number'
    ) {
      return value as GpsCoordinates;
    }
    return null;
  }
}
