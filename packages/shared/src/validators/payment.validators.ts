import { z } from 'zod';
import { PAYMENT_METHOD, type PaymentMethod } from '../constants/enums.constants';

const PAYMENT_METHOD_VALUES = Object.values(PAYMENT_METHOD) as [PaymentMethod, ...PaymentMethod[]];

/** Formato `YYYY-MM` usado por `Payment.period` — espejo de `PERIOD_REGEX` del backend. */
export const PERIOD_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Modal "Generar cobro" del panel de pagos del arrendador/inmobiliaria
 * (sección 8.2/8.4). Refleja `GeneratePaymentDto`.
 */
export const generatePaymentSchema = z.object({
  contractId: z.string().min(1, { message: 'Selecciona un contrato' }),
  period: z.string().regex(PERIOD_REGEX, { message: 'El período debe tener el formato YYYY-MM' }),
  dueDate: z.string().min(1, { message: 'Selecciona la fecha de vencimiento' }),
});
export type GeneratePaymentInput = z.infer<typeof generatePaymentSchema>;

/**
 * Modal "Generar cobros masivos" — [AGENCY_ADMIN]. Refleja
 * `GenerateBulkPaymentDto`.
 */
export const generateBulkPaymentSchema = z.object({
  period: z.string().regex(PERIOD_REGEX, { message: 'El período debe tener el formato YYYY-MM' }),
  dueDate: z.string().min(1, { message: 'Selecciona la fecha de vencimiento' }),
});
export type GenerateBulkPaymentInput = z.infer<typeof generateBulkPaymentSchema>;

/** Selector de método en `/tenant/payments/:id/pay`. Refleja `PayPaymentDto`. */
export const payPaymentSchema = z.object({
  method: z.enum(PAYMENT_METHOD_VALUES, { message: 'Selecciona un método de pago' }),
});
export type PayPaymentInput = z.infer<typeof payPaymentSchema>;
