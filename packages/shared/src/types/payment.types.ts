import type { PaymentMethod, PaymentStatus } from '../constants/enums.constants';
import type { ContractWithProperty } from './contract.types';

/**
 * Representación de un cobro mensual, compartida entre frontend y backend.
 * Refleja el modelo `Payment` de prisma/schema.prisma (sin las relaciones).
 * `receiptUrl` viaja como el path interno del storage — para descargarlo hay
 * que pedir la URL firmada con `GET /:id/receipt` (regla absoluta #9).
 */
export interface Payment {
  id: string;
  contractId: string;
  tenantId: string;
  amount: number;
  period: string;
  dueDate: string;
  method: PaymentMethod | null;
  status: PaymentStatus;
  epaycoTransactionId: string | null;
  receiptUrl: string | null;
  receiptNumber: number;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `GET /api/payments/:id` — incluye el contrato (con el inmueble) relacionado. */
export interface PaymentWithContract extends Payment {
  contract: ContractWithProperty;
}

/** Respuesta de `GET /api/payments`. */
export interface PaginatedPayments {
  items: Payment[];
  total: number;
  page: number;
  limit: number;
}

/** Filtros/paginación de `GET /api/payments` (refleja `ListPaymentsQueryDto`). */
export interface PaymentFilters {
  contractId?: string;
  status?: PaymentStatus;
  period?: string;
  page?: number;
  limit?: number;
}

/** Payload de `POST /api/payments/generate` (refleja `GeneratePaymentDto`). */
export interface GeneratePaymentPayload {
  contractId: string;
  period: string;
  dueDate: string;
}

/** Payload de `POST /api/payments/generate-bulk` (refleja `GenerateBulkPaymentDto`). */
export interface GenerateBulkPaymentPayload {
  period: string;
  dueDate: string;
}

/** Respuesta de `POST /api/payments/generate-bulk`. */
export interface GenerateBulkPaymentResult {
  created: number;
  skipped: number;
}

/** Payload de `POST /api/payments/:id/pay` (refleja `PayPaymentDto`). */
export interface PayPaymentPayload {
  method: PaymentMethod;
}

/** Respuesta de `POST /api/payments/:id/pay` — sección 9.1, paso 3. */
export interface PayPaymentResult {
  checkoutUrl: string;
}

/** Respuesta de `GET /api/payments/:id/receipt`. */
export interface PaymentReceiptResult {
  url: string;
}
