import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHmac, randomBytes } from 'crypto';
import {
  INVITATION_EXPIRATION_DAYS,
  MAGIC_LINK_EXPIRATION_MINUTES,
  PASSWORD_RESET_EXPIRES_IN,
  PASSWORD_RESET_TOKEN_PURPOSE,
} from '../common/constants/auth.constants';
import { msFromDuration, secondsFromDuration } from '../common/utils/duration.util';
import { AppConfig } from '../config/configuration';
import { MailService } from '../notifications/mail/mail.service';
import { magicLinkTemplate } from '../notifications/mail/templates/magic-link.template';
import { passwordResetTemplate } from '../notifications/mail/templates/password-reset.template';
import { welcomeTemplate } from '../notifications/mail/templates/welcome.template';
import { PrismaService } from '../prisma/prisma.service';
import { AcceptInvitationDto } from './dto/accept-invitation.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { MagicLinkRequestDto } from './dto/magic-link-request.dto';
import { MagicLinkVerifyDto } from './dto/magic-link-verify.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { JwtAccessPayload, PasswordResetPayload } from './types/jwt-payload.type';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export type PublicUser = Omit<User, 'passwordHash'>;

const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AppConfig, true>,
    private readonly mailService: MailService,
  ) {}

  // ─── Registro ────────────────────────────────────────────────────────

  async register(dto: RegisterDto): Promise<PublicUser> {
    const existingUser = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (existingUser) {
      throw new ConflictException('Ya existe una cuenta registrada con este correo');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        role: dto.role,
        passwordHash,
      },
    });

    const { subject, html } = welcomeTemplate({ name: user.name });
    await this.mailService.send({ to: user.email, subject, html });

    return this.toPublicUser(user);
  }

  // ─── Login / logout / refresh ───────────────────────────────────────

  async login(dto: LoginDto): Promise<{ user: PublicUser; tokens: AuthTokens }> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Tu cuenta está inactiva. Contacta al soporte');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);

    if (!passwordMatches) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    const tokens = await this.issueTokens(user);

    return { user: this.toPublicUser(user), tokens };
  }

  async refresh(
    refreshToken: string | undefined,
  ): Promise<{ user: PublicUser; tokens: AuthTokens }> {
    if (!refreshToken) {
      throw new UnauthorizedException('No se encontró la sesión. Inicia sesión de nuevo');
    }

    const { refreshSecret } = this.configService.get('jwt', { infer: true });

    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string }>(refreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('La sesión expiró. Inicia sesión de nuevo');
    }

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
    });

    if (!storedToken || storedToken.userId !== payload.sub || storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('La sesión expiró. Inicia sesión de nuevo');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Tu cuenta está inactiva. Contacta al soporte');
    }

    // Rotación: se invalida el token usado y se emite uno nuevo.
    await this.prisma.refreshToken.delete({ where: { id: storedToken.id } });

    const tokens = await this.issueTokens(user);

    return { user: this.toPublicUser(user), tokens };
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }

    await this.prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
  }

  private async issueTokens(user: User): Promise<AuthTokens> {
    const { refreshSecret, refreshExpiresIn } = this.configService.get('jwt', { infer: true });

    const accessPayload: JwtAccessPayload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = await this.jwtService.signAsync(accessPayload);

    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id },
      { secret: refreshSecret, expiresIn: secondsFromDuration(refreshExpiresIn) },
    );

    const refreshTokenExpiresAt = new Date(Date.now() + msFromDuration(refreshExpiresIn));

    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshTokenExpiresAt,
      },
    });

    return { accessToken, refreshToken, refreshTokenExpiresAt };
  }

  // ─── Magic link ──────────────────────────────────────────────────────

  async requestMagicLink(dto: MagicLinkRequestDto): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    // Respuesta genérica sin importar si el correo existe, para no filtrar
    // qué correos están registrados.
    if (!user || !user.isActive) {
      this.logger.debug(`Magic link solicitado para un correo no registrado: ${dto.email}`);
      return;
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + MAGIC_LINK_EXPIRATION_MINUTES * 60 * 1000);

    await this.prisma.magicLink.create({
      data: { token, userId: user.id, expiresAt },
    });

    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const magicLinkUrl = `${frontendUrl}/magic-link?token=${token}`;

    const { subject, html } = magicLinkTemplate({
      name: user.name,
      magicLinkUrl,
      expirationMinutes: MAGIC_LINK_EXPIRATION_MINUTES,
    });

    await this.mailService.send({ to: user.email, subject, html });
  }

  async verifyMagicLink(
    dto: MagicLinkVerifyDto,
  ): Promise<{ user: PublicUser; tokens: AuthTokens }> {
    const magicLink = await this.prisma.magicLink.findUnique({ where: { token: dto.token } });

    if (!magicLink || magicLink.used || magicLink.expiresAt < new Date()) {
      throw new UnauthorizedException('El enlace de acceso no es válido o ya expiró');
    }

    const user = await this.prisma.user.findUnique({ where: { id: magicLink.userId } });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('El enlace de acceso no es válido o ya expiró');
    }

    await this.prisma.magicLink.update({
      where: { id: magicLink.id },
      data: { used: true },
    });

    const tokens = await this.issueTokens(user);

    return { user: this.toPublicUser(user), tokens };
  }

  // ─── Invitaciones (arrendatario / agente) ───────────────────────────

  /**
   * Genera un token de invitación de un solo uso para `userId`, persistido
   * en la tabla `MagicLink` con una expiración extendida (7 días en lugar
   * de los 15 minutos del magic link de login). Usado por `UsersService`
   * (invite-tenant) y `AgencyService` (invite-agent) — la emisión del token
   * vive únicamente aquí para no duplicar la lógica de generación/expiración.
   */
  async generateInvitationToken(userId: string): Promise<string> {
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + INVITATION_EXPIRATION_DAYS * 24 * 60 * 60 * 1000);

    await this.prisma.magicLink.create({
      data: { token, userId, expiresAt },
    });

    return token;
  }

  /**
   * Acepta una invitación (arrendatario o agente): valida el token, define
   * nombre + contraseña del usuario invitado, marca su email como
   * verificado, invalida el token y arranca sesión (mismo mecanismo de
   * emisión de tokens que login/magic-link).
   */
  async acceptInvitation(
    dto: AcceptInvitationDto,
  ): Promise<{ user: PublicUser; tokens: AuthTokens }> {
    const invitation = await this.prisma.magicLink.findUnique({ where: { token: dto.token } });

    if (!invitation || invitation.used || invitation.expiresAt < new Date()) {
      throw new UnauthorizedException('La invitación no es válida o ya expiró');
    }

    const invitedUser = await this.prisma.user.findUnique({ where: { id: invitation.userId } });

    if (!invitedUser || !invitedUser.isActive) {
      throw new UnauthorizedException('La invitación no es válida o ya expiró');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    const user = await this.prisma.user.update({
      where: { id: invitedUser.id },
      data: { name: dto.name, passwordHash, emailVerified: true },
    });

    await this.prisma.magicLink.update({
      where: { id: invitation.id },
      data: { used: true },
    });

    const { subject, html } = welcomeTemplate({ name: user.name });
    await this.mailService.send({ to: user.email, subject, html });

    const tokens = await this.issueTokens(user);

    return { user: this.toPublicUser(user), tokens };
  }

  // ─── Forgot / reset password ────────────────────────────────────────

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (!user || !user.isActive) {
      this.logger.debug(
        `Reset de contraseña solicitado para un correo no registrado: ${dto.email}`,
      );
      return;
    }

    const { secret } = this.configService.get('jwt', { infer: true });

    // Fix de seguridad (token de reset de un solo uso, SIN tocar el schema
    // Prisma — regla absoluta #1: no se agrega un modelo `PasswordResetToken`
    // nuevo). El token se firma con un secreto DERIVADO de JWT_SECRET +
    // `user.passwordHash` (ver `derivePasswordResetSecret`). Como
    // `resetPassword` cambia `passwordHash` al final, el secreto derivado
    // cambia con él y CUALQUIER token de reset emitido antes de ese cambio
    // (incluido el que se acaba de usar) deja de verificar — un solo uso
    // efectivo y stateless, sin necesitar una tabla de tokens usados.
    const resetSecret = this.derivePasswordResetSecret(secret, user.passwordHash);

    const resetToken = await this.jwtService.signAsync(
      { sub: user.id, purpose: PASSWORD_RESET_TOKEN_PURPOSE } satisfies PasswordResetPayload,
      { secret: resetSecret, expiresIn: secondsFromDuration(PASSWORD_RESET_EXPIRES_IN) },
    );

    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

    const { subject, html } = passwordResetTemplate({
      name: user.name,
      resetUrl,
      expiresIn: PASSWORD_RESET_EXPIRES_IN,
    });

    await this.mailService.send({ to: user.email, subject, html });
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const { secret } = this.configService.get('jwt', { infer: true });

    // El token está firmado con un secreto derivado del `passwordHash`
    // ACTUAL del usuario (ver `forgotPassword`), que todavía no se conoce en
    // este punto — se decodifica sin verificar solo para extraer `sub` y
    // poder cargar al usuario y derivar el secreto correcto. `decode()` no
    // valida la firma: la validación real ocurre justo después con
    // `verifyAsync` usando el secreto derivado.
    const unverifiedPayload = this.jwtService.decode(
      dto.token,
    ) as Partial<PasswordResetPayload> | null;

    if (!unverifiedPayload || typeof unverifiedPayload.sub !== 'string') {
      throw new BadRequestException('El enlace de recuperación no es válido o ya expiró');
    }

    const user = await this.prisma.user.findUnique({ where: { id: unverifiedPayload.sub } });

    if (!user) {
      throw new BadRequestException('El enlace de recuperación no es válido o ya expiró');
    }

    const resetSecret = this.derivePasswordResetSecret(secret, user.passwordHash);

    let payload: PasswordResetPayload;
    try {
      payload = await this.jwtService.verifyAsync<PasswordResetPayload>(dto.token, {
        secret: resetSecret,
      });
    } catch {
      // Firma inválida: token expirado, alterado, o ya usado (el hash de
      // contraseña ya cambió y el secreto derivado ya no coincide).
      throw new BadRequestException('El enlace de recuperación no es válido o ya expiró');
    }

    if (payload.purpose !== PASSWORD_RESET_TOKEN_PURPOSE || payload.sub !== user.id) {
      throw new BadRequestException('El enlace de recuperación no es válido o ya expiró');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // Por seguridad, se cierra sesión en todos los dispositivos al cambiar
    // la contraseña.
    await this.prisma.refreshToken.deleteMany({ where: { userId: user.id } });
  }

  /**
   * Deriva el secreto de firma del token de reset a partir de `JWT_SECRET` +
   * el `passwordHash` vigente del usuario (HMAC-SHA256). Ver el comentario
   * de `forgotPassword` para la justificación completa de este mecanismo de
   * un solo uso sin cambios de schema.
   */
  private derivePasswordResetSecret(baseSecret: string, passwordHash: string | null): string {
    return createHmac('sha256', baseSecret)
      .update(passwordHash ?? 'no-password-set')
      .digest('hex');
  }

  // ─── Perfil ──────────────────────────────────────────────────────────

  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    return this.toPublicUser(user);
  }

  async updateMe(userId: string, dto: UpdateMeDto): Promise<PublicUser> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name,
        phone: dto.phone,
        avatarUrl: dto.avatarUrl,
      },
    });

    return this.toPublicUser(user);
  }

  private toPublicUser(user: User): PublicUser {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }
}
