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
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateMaintenanceRequestDto } from './dto/create-maintenance-request.dto';
import { ListMaintenanceQueryDto } from './dto/list-maintenance-query.dto';
import { UpdateMaintenanceStatusDto } from './dto/update-maintenance-status.dto';
import {
  MaintenanceRequestWithHistory,
  MaintenanceService,
  PaginatedMaintenanceRequests,
} from './maintenance.service';

const MAX_PHOTOS_PER_REQUEST = 5;
const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_PHOTO_MIMETYPE_REGEX = /^image\/(jpeg|png|webp|gif)$/;

/**
 * `/api/maintenance` — reportes de mantenimiento con análisis IA (sección 7,
 * Bloque 10). Sin `@Roles()` en los endpoints: cualquier rol autenticado
 * puede acceder según su ownership sobre el inmueble o el reporte (landlord
 * dueño, staff de agencia, tenant con contrato activo, o quien reportó el
 * daño) — verificado dentro de `MaintenanceService`, mismo criterio que
 * `ServiceBillsController`.
 */
@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Post()
  @UseInterceptors(
    FilesInterceptor('photos', MAX_PHOTOS_PER_REQUEST, {
      storage: memoryStorage(),
      limits: { fileSize: MAX_PHOTO_SIZE_BYTES },
    }),
  )
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMaintenanceRequestDto,
    @UploadedFiles(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_PHOTO_SIZE_BYTES,
            message: 'Cada foto debe pesar máximo 10MB',
          }),
          new FileTypeValidator({ fileType: ALLOWED_PHOTO_MIMETYPE_REGEX }),
        ],
        fileIsRequired: true,
      }),
    )
    files: Express.Multer.File[],
  ): Promise<MaintenanceRequestWithHistory> {
    return this.maintenanceService.create(user, dto, files);
  }

  @Get('property/:propertyId')
  async findByProperty(
    @CurrentUser() user: AuthenticatedUser,
    @Param('propertyId') propertyId: string,
    @Query() query: ListMaintenanceQueryDto,
  ): Promise<PaginatedMaintenanceRequests> {
    return this.maintenanceService.findByProperty(user, propertyId, query);
  }

  /**
   * GET /api/maintenance — extensión de la sección 7 requerida por las
   * pantallas de lista global de la sección 8 (`/landlord/maintenance` y
   * `/tenant/maintenance`, ver `MaintenanceService.findMany`).
   */
  @Get()
  async findMany(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListMaintenanceQueryDto,
  ): Promise<PaginatedMaintenanceRequests> {
    return this.maintenanceService.findMany(user, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<MaintenanceRequestWithHistory> {
    return this.maintenanceService.findOne(user, id);
  }

  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateMaintenanceStatusDto,
  ): Promise<MaintenanceRequestWithHistory> {
    return this.maintenanceService.updateStatus(user, id, dto);
  }

  @Post(':id/photos')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FilesInterceptor('photos', MAX_PHOTOS_PER_REQUEST, {
      storage: memoryStorage(),
      limits: { fileSize: MAX_PHOTO_SIZE_BYTES },
    }),
  )
  async addPhotos(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @UploadedFiles(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_PHOTO_SIZE_BYTES,
            message: 'Cada foto debe pesar máximo 10MB',
          }),
          new FileTypeValidator({ fileType: ALLOWED_PHOTO_MIMETYPE_REGEX }),
        ],
        fileIsRequired: true,
      }),
    )
    files: Express.Multer.File[],
  ): Promise<MaintenanceRequestWithHistory> {
    return this.maintenanceService.addPhotos(user, id, files);
  }
}
