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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InventoryItem, UserRole } from '@prisma/client';
import { memoryStorage } from 'multer';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { SignInventoryDto } from './dto/sign-inventory.dto';
import { UpdateInventoryItemDto } from './dto/update-inventory-item.dto';
import {
  DepreciationCalculationResult,
  InventoryService,
  InventoryWithItems,
} from './inventory.service';

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_MIMETYPE_REGEX = /^image\/(jpeg|jpg|png|webp|gif)$/;

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateInventoryDto,
  ): Promise<InventoryWithItems> {
    return this.inventoryService.create(user, dto);
  }

  @Get('contract/:contractId')
  async findByContract(
    @CurrentUser() user: AuthenticatedUser,
    @Param('contractId') contractId: string,
  ): Promise<InventoryWithItems[]> {
    return this.inventoryService.findByContract(user, contractId);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<InventoryWithItems> {
    return this.inventoryService.findOne(user, id);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Post(':id/items')
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_PHOTO_SIZE_BYTES },
    }),
  )
  async addItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CreateInventoryItemDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_PHOTO_SIZE_BYTES,
            message: 'La foto debe pesar máximo 5MB',
          }),
          new FileTypeValidator({ fileType: ALLOWED_PHOTO_MIMETYPE_REGEX }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ): Promise<InventoryItem> {
    return this.inventoryService.addItem(user, id, dto, file);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Patch(':id/items/:itemId')
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_PHOTO_SIZE_BYTES },
    }),
  )
  async updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateInventoryItemDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_PHOTO_SIZE_BYTES,
            message: 'La foto debe pesar máximo 5MB',
          }),
          new FileTypeValidator({ fileType: ALLOWED_PHOTO_MIMETYPE_REGEX }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ): Promise<InventoryItem> {
    return this.inventoryService.updateItem(user, id, itemId, dto, file);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @Delete(':id/items/:itemId')
  @HttpCode(HttpStatus.OK)
  async removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('itemId') itemId: string,
  ): Promise<{ deleted: true }> {
    return this.inventoryService.removeItem(user, id, itemId);
  }

  @HttpCode(HttpStatus.OK)
  @Post(':id/sign')
  async sign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SignInventoryDto,
  ): Promise<InventoryWithItems> {
    return this.inventoryService.sign(user, id, dto);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN, UserRole.AGENT)
  @HttpCode(HttpStatus.OK)
  @Post(':id/calculate-depreciation')
  async calculateDepreciation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<DepreciationCalculationResult> {
    return this.inventoryService.calculateDepreciation(user, id);
  }
}
