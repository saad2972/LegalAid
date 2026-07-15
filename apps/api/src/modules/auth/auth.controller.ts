import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ErrorCode } from '@legalaid/shared';
import type { CookieOptions, Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { Public } from '../../common/decorators/public.decorator';
import type { Env } from '../../config/env';
import { AuthService, AuthResult } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { RegisterInviteDto } from './dto/register-invite.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';

const REFRESH_COOKIE_NAME = 'refreshToken';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService<Env, true>,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Citizen self-registration (instant activation, no email verification)' })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response): Promise<AuthResponseDto> {
    const result = await this.authService.registerCitizen(dto);
    return this.respondWithSession(result, res);
  }

  @Public()
  @Post('register/invite')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Volunteer registration via a supervisor/admin-issued invite token' })
  async registerInvite(
    @Body() dto: RegisterInviteDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authService.registerVolunteerFromInvite(dto);
    return this.respondWithSession(result, res);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email + password' })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response): Promise<AuthResponseDto> {
    const result = await this.authService.login(dto);
    return this.respondWithSession(result, res);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate the refresh token (read from cookie) and issue a new access token' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<AuthResponseDto> {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!rawToken) {
      throw new UnauthorizedException({ code: ErrorCode.TOKEN_INVALID, message: 'No refresh token cookie present.' });
    }
    const result = await this.authService.refresh(rawToken);
    return this.respondWithSession(result, res);
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke the current refresh token and clear the cookie (requires a valid access token)' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<{ success: true }> {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    await this.authService.logout(rawToken);
    res.clearCookie(REFRESH_COOKIE_NAME, this.cookieOptions());
    return { success: true };
  }

  private respondWithSession(result: AuthResult, res: Response): AuthResponseDto {
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, this.cookieOptions());
    return { accessToken: result.accessToken, user: result.user };
  }

  private cookieOptions(): CookieOptions {
    const isProduction = this.configService.get('NODE_ENV', { infer: true }) === 'production';
    return {
      httpOnly: true,
      // Only force Secure in production — forcing it in local http:// dev would
      // silently stop the browser from ever sending the cookie back.
      secure: isProduction,
      sameSite: 'lax',
      // Must match the real mounted path (global prefix api/v1 + /auth) or the
      // browser will never send the cookie back to /auth/refresh or /auth/logout.
      path: '/api/v1/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
  }
}
