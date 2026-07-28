import { PaymentMethod } from '@prisma/client';
import { IsEnum } from 'class-validator';

/** POST /api/payments/:id/pay — [TENANT dueño del pago] método elegido para el checkout de ePayco. */
export class PayPaymentDto {
  @IsEnum(PaymentMethod, { message: 'El método de pago no es válido' })
  method!: PaymentMethod;
}
