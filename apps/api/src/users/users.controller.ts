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
import { UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { InviteTenantDto } from './dto/invite-tenant.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginatedUsers, UsersService } from './users.service';
import { PublicUser } from '../auth/auth.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles(UserRole.AGENCY_ADMIN)
  @Get()
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListUsersQueryDto,
  ): Promise<PaginatedUsers> {
    return this.usersService.findAgencyUsers(user, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<PublicUser> {
    return this.usersService.findOne(user, id);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<PublicUser> {
    return this.usersService.update(user, id, dto);
  }

  @Delete(':id')
  async deactivate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<PublicUser> {
    return this.usersService.deactivate(user, id);
  }

  @Roles(UserRole.LANDLORD, UserRole.AGENT, UserRole.AGENCY_ADMIN)
  @HttpCode(HttpStatus.OK)
  @Post('invite-tenant')
  async inviteTenant(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InviteTenantDto,
  ): Promise<PublicUser> {
    return this.usersService.inviteTenant(user, dto);
  }
}
