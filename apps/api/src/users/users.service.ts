import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User, UserRole } from '@prisma/client';
import { AuthService, PublicUser } from '../auth/auth.service';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { INVITATION_EXPIRATION_DAYS } from '../common/constants/auth.constants';
import { AppConfig } from '../config/configuration';
import { MailService } from '../notifications/mail/mail.service';
import { tenantInvitationTemplate } from '../notifications/mail/templates/tenant-invitation.template';
import { PrismaService } from '../prisma/prisma.service';
import { InviteTenantDto } from './dto/invite-tenant.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';

export interface PaginatedUsers {
  items: PublicUser[];
  total: number;
  page: number;
  limit: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  /** GET /api/users — [AGENCY_ADMIN] lista los usuarios de su propia agencia. */
  async findAgencyUsers(
    requester: AuthenticatedUser,
    query: ListUsersQueryDto,
  ): Promise<PaginatedUsers> {
    if (!requester.agencyId) {
      throw new ForbiddenException('No perteneces a ninguna agencia');
    }

    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { agencyId: requester.agencyId },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where: { agencyId: requester.agencyId } }),
    ]);

    return { items: items.map((user) => this.toPublicUser(user)), total, page, limit };
  }

  /**
   * GET /api/users/:id — ownership (sección 6): el propio usuario, un
   * miembro de la misma agencia (AGENCY_ADMIN/AGENT), o un arrendador que
   * tiene un contrato con ese arrendatario.
   */
  async findOne(requester: AuthenticatedUser, id: string): Promise<PublicUser> {
    const target = await this.findUserOrFail(id);

    const allowed = await this.canView(requester, target);
    if (!allowed) {
      throw new ForbiddenException('No tienes permiso para ver este usuario');
    }

    return this.toPublicUser(target);
  }

  /** PATCH /api/users/:id — el propio usuario, o AGENCY_ADMIN sobre miembros de su agencia. */
  async update(requester: AuthenticatedUser, id: string, dto: UpdateUserDto): Promise<PublicUser> {
    const target = await this.findUserOrFail(id);

    if (!this.canModify(requester, target)) {
      throw new ForbiddenException('No tienes permiso para modificar este usuario');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { name: dto.name, phone: dto.phone, avatarUrl: dto.avatarUrl },
    });

    return this.toPublicUser(updated);
  }

  /** DELETE /api/users/:id — desactiva (isActive=false), nunca borrado físico. */
  async deactivate(requester: AuthenticatedUser, id: string): Promise<PublicUser> {
    const target = await this.findUserOrFail(id);

    if (!this.canModify(requester, target)) {
      throw new ForbiddenException('No tienes permiso para desactivar este usuario');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive: false },
    });

    return this.toPublicUser(updated);
  }

  /**
   * POST /api/users/invite-tenant — [LANDLORD, AGENT, AGENCY_ADMIN]. Crea el
   * usuario TENANT sin passwordHash si no existe (o reutiliza el existente
   * con ese rol), genera el token de invitación y envía el email.
   */
  async inviteTenant(inviter: AuthenticatedUser, dto: InviteTenantDto): Promise<PublicUser> {
    let tenant = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (tenant && tenant.role !== UserRole.TENANT) {
      throw new ConflictException(
        'Ya existe una cuenta registrada con este correo con un rol distinto',
      );
    }

    if (!tenant) {
      tenant = await this.prisma.user.create({
        data: {
          email: dto.email,
          name: dto.name ?? dto.email.split('@')[0],
          phone: dto.phone,
          role: UserRole.TENANT,
        },
      });
    }

    const token = await this.authService.generateInvitationToken(tenant.id);
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const inviteUrl = `${frontendUrl}/invite/${token}`;

    const { subject, html } = tenantInvitationTemplate({
      name: tenant.name,
      inviteUrl,
      inviterName: inviter.name,
      roleLabel: 'arrendatario',
      expirationDays: INVITATION_EXPIRATION_DAYS,
    });

    await this.mailService.send({ to: tenant.email, subject, html });

    return this.toPublicUser(tenant);
  }

  private async findUserOrFail(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException('El usuario no existe');
    }

    return user;
  }

  private async canView(requester: AuthenticatedUser, target: User): Promise<boolean> {
    if (requester.id === target.id) {
      return true;
    }

    const isAgencyStaff =
      requester.role === UserRole.AGENCY_ADMIN || requester.role === UserRole.AGENT;
    if (isAgencyStaff && requester.agencyId !== null && requester.agencyId === target.agencyId) {
      return true;
    }

    if (requester.role === UserRole.LANDLORD) {
      const sharedContract = await this.prisma.contract.findFirst({
        where: { landlordId: requester.id, tenantId: target.id },
        select: { id: true },
      });

      if (sharedContract) {
        return true;
      }
    }

    return false;
  }

  private canModify(requester: AuthenticatedUser, target: User): boolean {
    if (requester.id === target.id) {
      return true;
    }

    return (
      requester.role === UserRole.AGENCY_ADMIN &&
      requester.agencyId !== null &&
      requester.agencyId === target.agencyId
    );
  }

  private toPublicUser(user: User): PublicUser {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }
}
