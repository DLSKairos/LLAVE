import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { AnalyzeMaintenanceDto } from './dto/analyze-maintenance.dto';
import { AnalyzeServiceBillDto } from './dto/analyze-service-bill.dto';
import { CalculateDepreciationDto } from './dto/calculate-depreciation.dto';
import { GenerateContractDto } from './dto/generate-contract.dto';
import {
  AiService,
  DepreciationItemResult,
  MaintenanceAnalysisResult,
  ServiceBillAnalysisResult,
} from './ai.service';

/**
 * `/api/ai` — módulo interno de IA (sección 7/9.3 del documento maestro).
 * `generate-contract` (Bloque 5), `calculate-depreciation` (Bloque 6),
 * `analyze-service-bill` (Bloque 9) y `analyze-maintenance` (Bloque 10) ya
 * están disponibles.
 */
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post('generate-contract')
  async generateContract(@Body() dto: GenerateContractDto): Promise<{ contractText: string }> {
    const contractText = await this.aiService.generateContract(dto);
    return { contractText };
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT, UserRole.TENANT)
  @HttpCode(HttpStatus.OK)
  @Post('analyze-service-bill')
  async analyzeServiceBill(@Body() dto: AnalyzeServiceBillDto): Promise<ServiceBillAnalysisResult> {
    return this.aiService.analyzeServiceBill(dto.imageBase64, dto.mimeType);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT, UserRole.TENANT)
  @HttpCode(HttpStatus.OK)
  @Post('analyze-maintenance')
  async analyzeMaintenance(@Body() dto: AnalyzeMaintenanceDto): Promise<MaintenanceAnalysisResult> {
    return this.aiService.analyzeMaintenance(dto.description, dto.images, dto.urgencyReported);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post('calculate-depreciation')
  async calculateDepreciation(
    @Body() dto: CalculateDepreciationDto,
  ): Promise<{ items: DepreciationItemResult[] }> {
    const items = await this.aiService.calculateDepreciation(
      dto.items,
      new Date(dto.deliveryDate),
      new Date(dto.returnDate),
    );
    return { items };
  }
}
