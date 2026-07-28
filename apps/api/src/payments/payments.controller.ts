import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { Payment, PaymentStatus, UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { GenerateBulkPaymentDto } from './dto/generate-bulk-payment.dto';
import { GeneratePaymentDto } from './dto/generate-payment.dto';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto';
import { PayPaymentDto } from './dto/pay-payment.dto';
import {
  GenerateBulkResult,
  PaginatedPayments,
  PaymentWithContract,
  PaymentsService,
} from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Post('generate')
  async generate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: GeneratePaymentDto,
  ): Promise<Payment> {
    return this.paymentsService.generate(user, dto);
  }

  @Roles(UserRole.AGENCY_ADMIN)
  @Post('generate-bulk')
  async generateBulk(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: GenerateBulkPaymentDto,
  ): Promise<GenerateBulkResult> {
    return this.paymentsService.generateBulk(user, dto);
  }

  @Get()
  async findMany(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPaymentsQueryDto,
  ): Promise<PaginatedPayments> {
    return this.paymentsService.findMany(user, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<PaymentWithContract> {
    return this.paymentsService.findOne(user, id);
  }

  @Roles(UserRole.TENANT)
  @HttpCode(HttpStatus.OK)
  @Post(':id/pay')
  async pay(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: PayPaymentDto,
  ): Promise<{ checkoutUrl: string }> {
    return this.paymentsService.pay(user, id, dto);
  }

  /**
   * POST /api/payments/epayco/webhook — [público]. `@Body()` se tipa como
   * `Record<string, unknown>` (no un DTO de class-validator) a propósito:
   * ver `EpaycoService.parseWebhookPayload` para el motivo (el
   * `ValidationPipe` global con `forbidNonWhitelisted: true` rechazaría el
   * payload real de ePayco, que trae muchos más campos de los que LLAVE usa).
   */
  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('epayco/webhook')
  async webhook(
    @Body() body: Record<string, unknown>,
  ): Promise<{ paymentId: string; status: PaymentStatus }> {
    return this.paymentsService.handleWebhook(body);
  }

  @Get(':id/receipt')
  async getReceipt(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<{ url: string }> {
    return this.paymentsService.getReceiptUrl(user, id);
  }
}
