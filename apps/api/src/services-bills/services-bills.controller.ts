import {
  Body,
  Controller,
  FileTypeValidator,
  Get,
  HttpCode,
  HttpStatus,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserRole } from '@prisma/client';
import { memoryStorage } from 'multer';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateServiceBillDto } from './dto/create-service-bill.dto';
import { ListServiceBillsQueryDto } from './dto/list-service-bills-query.dto';
import { UpdateServiceBillDto } from './dto/update-service-bill.dto';
import {
  PaginatedServiceBills,
  ServiceBillsService,
  ServiceBillWithSplits,
} from './services-bills.service';

const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_PHOTO_MIMETYPE_REGEX = /^image\/(jpeg|png|webp|gif)$/;

/**
 * `/api/service-bills` — recibos de servicios públicos con OCR por IA
 * (sección 7, Bloque 9). Sin `@Roles()` en los endpoints de lectura/subida:
 * cualquier rol autenticado puede acceder según su ownership sobre el
 * inmueble (landlord dueño, staff de agencia, o tenant con contrato activo)
 * — verificado dentro de `ServiceBillsService`, igual que
 * `ContractsController.sign`/`findOne`.
 */
@Controller('service-bills')
export class ServiceBillsController {
  constructor(private readonly serviceBillsService: ServiceBillsService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_PHOTO_SIZE_BYTES },
    }),
  )
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateServiceBillDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_PHOTO_SIZE_BYTES,
            message: 'La foto debe pesar máximo 10MB',
          }),
          new FileTypeValidator({ fileType: ALLOWED_PHOTO_MIMETYPE_REGEX }),
        ],
        fileIsRequired: true,
      }),
    )
    file: Express.Multer.File,
  ): Promise<ServiceBillWithSplits> {
    return this.serviceBillsService.create(user, dto, file);
  }

  @Get('property/:propertyId')
  async findByProperty(
    @CurrentUser() user: AuthenticatedUser,
    @Param('propertyId') propertyId: string,
    @Query() query: ListServiceBillsQueryDto,
  ): Promise<PaginatedServiceBills> {
    return this.serviceBillsService.findByProperty(user, propertyId, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ServiceBillWithSplits> {
    return this.serviceBillsService.findOne(user, id);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateServiceBillDto,
  ): Promise<ServiceBillWithSplits> {
    return this.serviceBillsService.update(user, id, dto);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post(':id/split')
  async split(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ServiceBillWithSplits> {
    return this.serviceBillsService.split(user, id);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post(':id/notify')
  async notify(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ServiceBillWithSplits> {
    return this.serviceBillsService.notify(user, id);
  }
}
