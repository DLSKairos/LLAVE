import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Contract, IpcRecord, ServiceUnit, UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  ContractWithProperty,
  ContractsService,
  PaginatedContracts,
  RenewContractResult,
} from './contracts.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { CreateServiceUnitDto } from './dto/create-service-unit.dto';
import { ListContractsQueryDto } from './dto/list-contracts-query.dto';
import { RenewContractDto } from './dto/renew-contract.dto';
import { SignContractDto } from './dto/sign-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';

@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateContractDto,
  ): Promise<Contract> {
    return this.contractsService.create(user, dto);
  }

  @Get()
  async findMany(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListContractsQueryDto,
  ): Promise<PaginatedContracts> {
    return this.contractsService.findMany(user, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ContractWithProperty> {
    return this.contractsService.findOne(user, id);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateContractDto,
  ): Promise<Contract> {
    return this.contractsService.update(user, id, dto);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post(':id/send')
  async send(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<Contract> {
    return this.contractsService.send(user, id);
  }

  @HttpCode(HttpStatus.OK)
  @Post(':id/sign')
  async sign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SignContractDto,
  ): Promise<Contract> {
    return this.contractsService.sign(user, id, dto);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post(':id/generate-pdf')
  async generatePdf(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<Contract> {
    return this.contractsService.generatePdf(user, id);
  }

  @Get(':id/pdf')
  async getPdf(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<{ url: string }> {
    return this.contractsService.getPdfUrl(user, id);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post(':id/renew')
  async renew(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: RenewContractDto,
  ): Promise<RenewContractResult> {
    return this.contractsService.renew(user, id, dto);
  }

  /** GET /api/contracts/:id/ipc-history — historial de reajustes de IPC del contrato (Bloque 11). */
  @Get(':id/ipc-history')
  async getIpcHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<IpcRecord[]> {
    return this.contractsService.getIpcHistory(user, id);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post(':id/terminate')
  async terminate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<Contract> {
    return this.contractsService.terminate(user, id);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Post(':id/service-units')
  async addServiceUnit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CreateServiceUnitDto,
  ): Promise<ServiceUnit> {
    return this.contractsService.addServiceUnit(user, id, dto);
  }

  @Get(':id/service-units')
  async listServiceUnits(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ServiceUnit[]> {
    return this.contractsService.listServiceUnits(user, id);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Delete(':id/service-units/:unitId')
  async removeServiceUnit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('unitId') unitId: string,
  ): Promise<{ deleted: true }> {
    return this.contractsService.removeServiceUnit(user, id, unitId);
  }
}
