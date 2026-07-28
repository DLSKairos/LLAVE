import { Injectable } from '@nestjs/common';
import { Contract, Payment, Property, User } from '@prisma/client';
import { formatCurrency, formatDateLong, formatPeriod } from '@llave/shared';
import PDFDocument from 'pdfkit';

export interface ReceiptPdfInput {
  payment: Payment;
  contract: Contract;
  property: Property;
  landlord: User;
  tenant: User;
}

const PAGE_MARGIN = 50;

const METHOD_LABEL: Record<string, string> = {
  PSE: 'PSE',
  CREDIT_CARD: 'Tarjeta de crédito',
  DEBIT_CARD: 'Tarjeta débito',
  NEQUI: 'Nequi',
  BANCOLOMBIA: 'Botón Bancolombia',
};

/**
 * Genera el recibo de pago en PDF con `pdfkit` (Bloque 7, sección 9.1 paso 8:
 * "genera recibo PDF"). Mismo patrón visual que `ContractPdfService`
 * (encabezado con branding LLAVE), en un único documento de una página con
 * el número de recibo consecutivo (`Payment.receiptNumber`) y los datos del
 * pago/contrato/inmueble.
 */
@Injectable()
export class ReceiptPdfService {
  async generate(input: ReceiptPdfInput): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'LETTER', margin: PAGE_MARGIN });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (error: Error) => reject(error));

      this.renderHeader(doc, input);
      this.renderDetails(doc, input);
      this.renderAmount(doc, input);
      this.renderFooter(doc, input);

      doc.end();
    });
  }

  private renderHeader(doc: PDFKit.PDFDocument, input: ReceiptPdfInput): void {
    doc.fontSize(22).fillColor('#111111').text('LLAVE', { align: 'center' });
    doc
      .fontSize(9)
      .fillColor('#666666')
      .text('Kairos · DLS Group SAS — "Llave en mano, arriendo en paz."', { align: 'center' });
    doc.moveDown(1.5);
    doc
      .fontSize(16)
      .fillColor('#111111')
      .text(`Recibo de pago No. ${input.payment.receiptNumber}`, { align: 'center' });
    doc.moveDown(1.5);
    doc.fillColor('#000000');
  }

  private renderDetails(doc: PDFKit.PDFDocument, input: ReceiptPdfInput): void {
    const { payment, property, contract, landlord, tenant } = input;

    doc.fontSize(11).fillColor('#000000');
    doc.text(`Inmueble: ${property.name}`);
    doc.text(`Dirección: ${property.address}, ${property.city}`);
    doc.moveDown(0.5);
    doc.text(`Arrendador: ${landlord.name} (${landlord.email})`);
    doc.text(`Arrendatario: ${tenant.name} (${tenant.email})`);
    doc.moveDown(0.5);
    doc.text(`Contrato: ${contract.id}`);
    doc.text(`Período facturado: ${formatPeriod(payment.period)}`);
    doc.text(`Fecha de vencimiento: ${formatDateLong(payment.dueDate)}`);
    doc.text(`Fecha de pago: ${payment.paidAt ? formatDateLong(payment.paidAt) : 'pendiente'}`);
    doc.text(
      `Método de pago: ${payment.method ? (METHOD_LABEL[payment.method] ?? payment.method) : 'no especificado'}`,
    );
    doc.moveDown(1.5);
  }

  private renderAmount(doc: PDFKit.PDFDocument, input: ReceiptPdfInput): void {
    doc
      .fontSize(18)
      .fillColor('#111111')
      .text(`Monto pagado: ${formatCurrency(input.payment.amount)}`, { align: 'center' });
    doc.fillColor('#000000');
    doc.moveDown(2);
  }

  private renderFooter(doc: PDFKit.PDFDocument, input: ReceiptPdfInput): void {
    doc
      .fontSize(8)
      .fillColor('#888888')
      .text(`ID de transacción ePayco: ${input.payment.epaycoTransactionId ?? 'no disponible'}`);
    doc.text(`Recibo generado el ${new Date().toISOString()}`);
    doc.fillColor('#000000');
  }
}
