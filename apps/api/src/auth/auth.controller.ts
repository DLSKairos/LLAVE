import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import {
  REFRESH_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_PATH,
} from '../common/constants/auth.constants';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { msFromDuration } from '../common/utils/duration.util';
import { AppConfig } from '../config/configuration';
import { AuthService, AuthTokens, PublicUser } from './auth.service';
import { AcceptInvitationDto } from './dto/accept-invitation.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { MagicLinkRequestDto } from './dto/magic-link-request.dto';
import { MagicLinkVerifyDto } from './dto/magic-link-verify.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { AuthenticatedUser } from './types/jwt-payload.type';

/**
 * Fix de seguridad (rate limiting en auth): límite estricto de 5
 * peticiones/60s (por IP), más agresivo que el límite global de 100/60s
 * (`ThrottlerModule.forRoot` en `AppModule`), aplicado a los endpoints de
 * auth más sensibles a fuerza bruta / abuso (login, registro, magic link,
 * forgot/reset password).
 */
const STRICT_AUTH_THROTTLE = { default: { limit: 5, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  @Public()
  @Throttle(STRICT_AUTH_THROTTLE)
  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<PublicUser> {
    return this.authService.register(dto);
  }

  @Public()
  @Throttle(STRICT_AUTH_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: PublicUser; accessToken: string }> {
    const { user, tokens } = await this.authService.login(dto);
    this.setRefreshTokenCookie(res, tokens);
    return { user, accessToken: tokens.accessToken };
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: PublicUser; accessToken: string }> {
    const refreshToken = this.getRefreshTokenFromCookie(req);
    const { user, tokens } = await this.authService.refresh(refreshToken);
    this.setRefreshTokenCookie(res, tokens);
    return { user, accessToken: tokens.accessToken };
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ loggedOut: true }> {
    const refreshToken = this.getRefreshTokenFromCookie(req);
    await this.authService.logout(refreshToken);
    this.clearRefreshTokenCookie(res);
    return { loggedOut: true };
  }

  @Public()
  @Throttle(STRICT_AUTH_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('magic-link/request')
  async requestMagicLink(@Body() dto: MagicLinkRequestDto): Promise<{ sent: true }> {
    await this.authService.requestMagicLink(dto);
    return { sent: true };
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('magic-link/verify')
  async verifyMagicLink(
    @Body() dto: MagicLinkVerifyDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: PublicUser; accessToken: string }> {
    const { user, tokens } = await this.authService.verifyMagicLink(dto);
    this.setRefreshTokenCookie(res, tokens);
    return { user, accessToken: tokens.accessToken };
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('invite/accept')
  async acceptInvitation(
    @Body() dto: AcceptInvitationDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: PublicUser; accessToken: string }> {
    const { user, tokens } = await this.authService.acceptInvitation(dto);
    this.setRefreshTokenCookie(res, tokens);
    return { user, accessToken: tokens.accessToken };
  }

  @Public()
  @Throttle(STRICT_AUTH_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<{ sent: true }> {
    await this.authService.forgotPassword(dto);
    return { sent: true };
  }

  @Public()
  @Throttle(STRICT_AUTH_THROTTLE)
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ reset: true }> {
    await this.authService.resetPassword(dto);
    return { reset: true };
  }

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser): Promise<PublicUser> {
    return this.authService.getMe(user.id);
  }

  @Patch('me')
  async updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMeDto,
  ): Promise<PublicUser> {
    return this.authService.updateMe(user.id, dto);
  }

  private setRefreshTokenCookie(res: Response, tokens: AuthTokens): void {
    const { nodeEnv, jwt } = this.getCookieContext();
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, tokens.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: nodeEnv === 'production',
      path: REFRESH_TOKEN_COOKIE_PATH,
      maxAge: msFromDuration(jwt.refreshExpiresIn),
    });
  }

  private clearRefreshTokenCookie(res: Response): void {
    const { nodeEnv } = this.getCookieContext();
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: nodeEnv === 'production',
      path: REFRESH_TOKEN_COOKIE_PATH,
    });
  }

  private getCookieContext(): Pick<AppConfig, 'nodeEnv' | 'jwt'> {
    return {
      nodeEnv: this.configService.get('nodeEnv', { infer: true }),
      jwt: this.configService.get('jwt', { infer: true }),
    };
  }

  private getRefreshTokenFromCookie(req: Request): string | undefined {
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    return cookies?.[REFRESH_TOKEN_COOKIE_NAME];
  }
}
