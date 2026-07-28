import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { TenantReview, UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewsService, TenantReviewProfile } from './reviews.service';

/**
 * `/api/reviews` — reseñas de arrendatarios al terminar contrato (sección 7,
 * Bloque 12). `GET /tenant/:tenantId` y `GET /contract/:contractId` no
 * declaran `@Roles()`: cualquier rol autenticado puede acceder según su
 * ownership/visibilidad, verificada dentro de `ReviewsService` (mismo
 * criterio que `MaintenanceController`).
 */
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReviewDto,
  ): Promise<TenantReview> {
    return this.reviewsService.create(user, dto);
  }

  @Get('tenant/:tenantId')
  async findByTenant(
    @CurrentUser() user: AuthenticatedUser,
    @Param('tenantId') tenantId: string,
  ): Promise<TenantReviewProfile> {
    return this.reviewsService.findByTenant(user, tenantId);
  }

  @Get('contract/:contractId')
  async findByContract(
    @CurrentUser() user: AuthenticatedUser,
    @Param('contractId') contractId: string,
  ): Promise<TenantReview> {
    return this.reviewsService.findByContract(user, contractId);
  }
}
