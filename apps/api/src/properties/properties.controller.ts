import {
  Body,
  Controller,
  Delete,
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
import { Property, UserRole } from '@prisma/client';
import { memoryStorage } from 'multer';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PaginatedTimelineEvents } from '../timeline/timeline.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { ListPropertiesQueryDto } from './dto/list-properties-query.dto';
import { ListTimelineQueryDto } from './dto/list-timeline-query.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { PaginatedProperties, PropertiesService } from './properties.service';

const MAX_PHOTOS_PER_UPLOAD = 10;
const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_MIMETYPE_REGEX = /^image\/(jpeg|jpg|png|webp|gif)$/;

@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePropertyDto,
  ): Promise<Property> {
    return this.propertiesService.create(user, dto);
  }

  @Get()
  async findMany(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPropertiesQueryDto,
  ): Promise<PaginatedProperties> {
    return this.propertiesService.findMany(user, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<Property> {
    return this.propertiesService.findOne(user, id);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdatePropertyDto,
  ): Promise<Property> {
    return this.propertiesService.update(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<{ deleted: true }> {
    await this.propertiesService.remove(user, id);
    return { deleted: true };
  }

  @Post(':id/photos')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FilesInterceptor('photos', MAX_PHOTOS_PER_UPLOAD, {
      storage: memoryStorage(),
      limits: { fileSize: MAX_PHOTO_SIZE_BYTES },
    }),
  )
  async uploadPhotos(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @UploadedFiles(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_PHOTO_SIZE_BYTES,
            message: 'Cada foto debe pesar máximo 5MB',
          }),
          new FileTypeValidator({ fileType: ALLOWED_PHOTO_MIMETYPE_REGEX }),
        ],
        fileIsRequired: true,
      }),
    )
    files: Express.Multer.File[],
  ): Promise<Property> {
    return this.propertiesService.addPhotos(user, id, files);
  }

  @Delete(':id/photos/:photoUrl')
  @HttpCode(HttpStatus.OK)
  async removePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('photoUrl') photoUrl: string,
  ): Promise<Property> {
    return this.propertiesService.removePhoto(user, id, photoUrl);
  }

  @Get(':id/timeline')
  async timeline(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query() query: ListTimelineQueryDto,
  ): Promise<PaginatedTimelineEvents> {
    return this.propertiesService.findTimeline(user, id, query.page, query.limit);
  }
}
