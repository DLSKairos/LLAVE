import { BadGatewayException, BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentMethod } from '@prisma/client';
import { createHash, randomUUID, timingSafeEqual } from 'crypto';
import { AppConfig } from '../config/configuration';

export interface CreateCheckoutInput {
  paymentId: string;
  amount: number;
  period: string;
  method: PaymentMethod;
  propertyName: string;
}

export interface CreateCheckoutResult {
  checkoutUrl: string;
  /** Referencia de la transacción antes de la confirmación (`Payment.epaycoTransactionId`). */
  reference: string;
}

/**
 * Campos mínimos que LLAVE necesita de la confirmación de ePayco (sección
 * 7/9.1). ePayco envía muchos más campos en el POST real
 * (`x_customer_*`, `x_extra2`, `x_extra3`, `x_franchise`, ...) que se
 * ignoran deliberadamente — ver `parseWebhookPayload`.
 */
export interface EpaycoWebhookPayload {
  x_ref_payco: string;
  x_transaction_id: string;
  x_amount: string;
  x_currency_code: string;
  x_signature: string;
  x_response: string;
  /** Identificador propio de LLAVE (`Payment.id`), enviado como `invoice`/`extra1` al crear el checkout. */
  x_id_invoice: string;
  p_cust_id_cliente: string;
}

const REQUIRED_WEBHOOK_FIELDS: Array<keyof EpaycoWebhookPayload> = [
  'x_ref_payco',
  'x_transaction_id',
  'x_amount',
  'x_currency_code',
  'x_signature',
  'x_response',
  'x_id_invoice',
  'p_cust_id_cliente',
];

/**
 * P_KEY usado para la fórmula de la firma cuando `EPAYCO_P_KEY` es el
 * placeholder de desarrollo (`"..."`). La validación de la firma NUNCA se
 * salta (regla absoluta #7) — en modo desarrollo simplemente se fija un
 * P_KEY conocido para poder simular la confirmación del webhook end-to-end
 * sin credenciales reales de ePayco.
 */
const DEV_P_KEY = 'dev';

const EPAYCO_AUTH_URL = 'https://apify.epayco.co/login/auth';
const EPAYCO_PAYMENT_LINK_URL = 'https://apify.epayco.co/payment/link/create';

/**
 * Envuelve la integración con ePayco (sección 9.1 del documento maestro):
 * creación de la referencia/URL de checkout y verificación de la firma del
 * webhook de confirmación.
 *
 * Modo desarrollo: si `EPAYCO_PUBLIC_KEY` no está configurada (vacía o el
 * placeholder `"..."`), `createCheckout` no llama a ePayco — genera una
 * referencia única local y devuelve una URL de "sandbox checkout" apuntando
 * al frontend, para poder probar el flujo de pago completo (incluida la
 * firma del webhook) sin credenciales reales. Mismo patrón que
 * `StorageService`/`MailService`/`AiService`.
 */
@Injectable()
export class EpaycoService {
  private readonly logger = new Logger(EpaycoService.name);
  private readonly checkoutDevMode: boolean;
  private readonly signatureDevMode: boolean;
  private readonly publicKey: string;
  private readonly privateKey: string;
  private readonly pKey: string;
  private readonly frontendUrl: string;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {
    const { publicKey, privateKey, pKey } = this.configService.get('epayco', { infer: true });
    this.publicKey = publicKey;
    this.privateKey = privateKey;
    this.pKey = pKey;
    this.frontendUrl = this.configService.get('frontendUrl', { infer: true });

    // Cada modo desarrollo se decide por su propia credencial (sección 7 del
    // encargo): el checkout depende de EPAYCO_PUBLIC_KEY, la firma del
    // webhook depende de EPAYCO_P_KEY. En la práctica ambas suelen
    // configurarse (o dejarse como placeholder) juntas, pero se mantienen
    // desacopladas para no atar una integración a la otra.
    this.checkoutDevMode = this.isPlaceholder(publicKey);
    this.signatureDevMode = this.isPlaceholder(pKey);

    if (this.checkoutDevMode) {
      this.logger.warn(
        'EPAYCO_PUBLIC_KEY no está configurada. Se generará un checkout simulado en lugar de llamar a la API de ePayco (modo desarrollo).',
      );
    }
    if (this.signatureDevMode) {
      this.logger.warn(
        `EPAYCO_P_KEY no está configurada. La firma del webhook se validará con P_KEY="${DEV_P_KEY}" en lugar del valor real (modo desarrollo). La validación de la firma NUNCA se salta.`,
      );
    }
  }

  /**
   * POST /api/payments/:id/pay — sección 9.1, pasos 2-3: el backend crea la
   * referencia de pago en ePayco y devuelve la URL de checkout al frontend.
   *
   * Modo producción: usa la API de "Payment Links" de ePayco — autenticación
   * con las llaves pública/privada contra `/login/auth` y creación del link
   * contra `/payment/link/create`, enviando `invoice`/`extra1` =
   * `paymentId` para que la confirmación del webhook (`x_id_invoice`)
   * permita identificar el `Payment` sin ambigüedad, sin depender de una
   * referencia generada por ePayco que todavía no existe en este punto del
   * flujo.
   */
  async createCheckout(input: CreateCheckoutInput): Promise<CreateCheckoutResult> {
    if (this.checkoutDevMode) {
      const reference = `DEV-${input.paymentId}-${randomUUID().slice(0, 8)}`;
      const checkoutUrl = `${this.frontendUrl}/payments/sandbox-checkout?ref=${encodeURIComponent(reference)}&paymentId=${encodeURIComponent(input.paymentId)}`;
      return { checkoutUrl, reference };
    }

    try {
      const authResponse = await fetch(
        `${EPAYCO_AUTH_URL}?public_key=${encodeURIComponent(this.publicKey)}&private_key=${encodeURIComponent(this.privateKey)}`,
      );
      const authData = (await authResponse.json()) as { token?: string };

      if (!authResponse.ok || !authData.token) {
        throw new Error('No se pudo autenticar contra la API de ePayco');
      }

      const linkResponse = await fetch(EPAYCO_PAYMENT_LINK_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authData.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Arriendo — ${input.propertyName}`,
          description: `Pago de arriendo, período ${input.period}`,
          invoice: input.paymentId,
          extra1: input.paymentId,
          currency: 'cop',
          amount: String(input.amount),
          country: 'co',
          lang: 'es',
          collect_shipping: false,
        }),
      });
      const linkData = (await linkResponse.json()) as { data?: { link?: string; id?: string } };

      if (!linkResponse.ok || !linkData.data?.link) {
        throw new Error('ePayco no devolvió un link de pago válido');
      }

      return { checkoutUrl: linkData.data.link, reference: linkData.data.id ?? input.paymentId };
    } catch (error) {
      this.logger.error(
        'No se pudo crear el checkout de ePayco',
        error instanceof Error ? error.stack : String(error),
      );
      throw new BadGatewayException(
        'No se pudo iniciar el pago con ePayco en este momento. Intenta de nuevo',
      );
    }
  }

  /**
   * Valida el shape mínimo del payload del webhook. Deliberadamente NO se
   * usa un DTO de `class-validator` en el controller para este endpoint:
   * ePayco envía muchos campos que LLAVE no modela, y el `ValidationPipe`
   * global tiene `forbidNonWhitelisted: true` (rechazaría el payload real).
   * En su lugar se valida manualmente la presencia de los campos
   * requeridos antes de calcular la firma.
   */
  parseWebhookPayload(body: Record<string, unknown>): EpaycoWebhookPayload {
    const payload = {} as EpaycoWebhookPayload;

    for (const field of REQUIRED_WEBHOOK_FIELDS) {
      const value = body[field];
      if (typeof value !== 'string' || value.trim() === '') {
        throw new BadRequestException(
          `El webhook de ePayco no incluye el campo requerido "${field}"`,
        );
      }
      payload[field] = value;
    }

    return payload;
  }

  /**
   * Valida la firma del webhook (regla absoluta #7 — SIEMPRE se valida
   * antes de procesar el pago, nunca se salta). Fórmula oficial de ePayco:
   * `sha256(p_cust_id_cliente^P_KEY^x_ref_payco^x_transaction_id^x_amount^x_currency_code)`.
   *
   * `p_cust_id_cliente` viaja en el propio payload del webhook (lo agrega
   * ePayco, no es una credencial que LLAVE configure), así que la
   * verificación no depende de ninguna variable de entorno adicional fuera
   * de `EPAYCO_P_KEY`.
   */
  validateSignature(payload: EpaycoWebhookPayload): boolean {
    const pKey = this.signatureDevMode ? DEV_P_KEY : this.pKey;
    const raw = [
      payload.p_cust_id_cliente,
      pKey,
      payload.x_ref_payco,
      payload.x_transaction_id,
      payload.x_amount,
      payload.x_currency_code,
    ].join('^');

    const expected = createHash('sha256').update(raw).digest('hex');
    return this.compareHashes(expected, payload.x_signature.toLowerCase());
  }

  private compareHashes(expected: string, provided: string): boolean {
    const expectedBuffer = Buffer.from(expected);
    const providedBuffer = Buffer.from(provided);

    if (expectedBuffer.length !== providedBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, providedBuffer);
  }

  private isPlaceholder(value: string): boolean {
    return !value || value.trim() === '' || value.trim() === '...';
  }
}
