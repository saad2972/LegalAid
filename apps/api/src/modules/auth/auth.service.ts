import { randomBytes, createHash } from 'crypto';
import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as argon2 from 'argon2';
import { Prisma } from '@legalaid/database';
import { ErrorCode, UserRole } from '@legalaid/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { Env } from '../../config/env';
import { AppEvents, AuthSessionsRevokedEvent } from '../../events/app-events';
import type { RegisterDto } from './dto/register.dto';
import type { RegisterInviteDto } from './dto/register-invite.dto';
import type { LoginDto } from './dto/login.dto';
import type { AccessTokenPayload } from './token.types';
import { AccountLockedException } from './common/account-locked.exception';

const FAILED_LOGIN_LIMIT = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const REFRESH_TOKEN_TTL_DAYS = 7;

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: UserRole;
    name: string;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<Env, true>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async registerCitizen(dto: RegisterDto): Promise<AuthResult> {
    const passwordHash = await argon2.hash(dto.password);

    let user;
    try {
      // role is always forced to citizen server-side — never trust the request body for it.
      user = await this.prisma.user.create({
        data: {
          email: dto.email.toLowerCase(),
          passwordHash,
          role: UserRole.citizen,
          name: dto.name,
          phone: dto.phone,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException({
          code: ErrorCode.EMAIL_ALREADY_EXISTS,
          message: 'An account with this email already exists.',
        });
      }
      throw err;
    }

    return this.issueSession(user.id, user.email, user.role, user.name);
  }

  async registerVolunteerFromInvite(dto: RegisterInviteDto): Promise<AuthResult> {
    const tokenHash = hashToken(dto.token);

    const invite = await this.prisma.inviteToken.findUnique({ where: { tokenHash } });

    if (!invite || invite.consumedAt || invite.expiresAt < new Date()) {
      throw new BadRequestException({
        code: ErrorCode.TOKEN_INVALID,
        message: 'This invite link is invalid, expired, or already used.',
      });
    }

    const passwordHash = await argon2.hash(dto.password);

    // Email comes from the invite record itself, not the request body, so nobody
    // can hijack an invite meant for someone else by supplying a different email.
    const result = await this.prisma.$transaction(async (tx) => {
      let user;
      try {
        user = await tx.user.create({
          data: {
            email: invite.email.toLowerCase(),
            passwordHash,
            role: UserRole.volunteer,
            name: dto.name,
            phone: dto.phone,
            assignedCity: invite.city,
          },
        });
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new ConflictException({
            code: ErrorCode.EMAIL_ALREADY_EXISTS,
            message: 'An account with this email already exists.',
          });
        }
        throw err;
      }

      await tx.inviteToken.update({
        where: { id: invite.id },
        data: { consumedAt: new Date() },
      });

      return user;
    });

    return this.issueSession(result.id, result.email, result.role, result.name);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });

    // Same generic error whether the email doesn't exist or the password is wrong —
    // never reveal which one it was.
    if (!user) {
      throw new UnauthorizedException({
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Incorrect email or password.',
      });
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const retryAfterSeconds = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000);
      throw new AccountLockedException(retryAfterSeconds);
    }

    const passwordValid = await argon2.verify(user.passwordHash, dto.password);

    if (!passwordValid) {
      // The Nth failure itself still reports as a normal wrong-password rejection;
      // the account only starts refusing outright on the NEXT attempt after that
      // (caught by the lockedUntil check above) — matching FR-010's "6th attempt" wording.
      await this.registerFailedLogin(user.id, user.failedLoginCount);
      throw new UnauthorizedException({
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Incorrect email or password.',
      });
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    return this.issueSession(user.id, user.email, user.role, user.name);
  }

  private async registerFailedLogin(userId: string, currentCount: number): Promise<void> {
    const newCount = currentCount + 1;
    const data: { failedLoginCount: number; lockedUntil?: Date } = { failedLoginCount: newCount };

    if (newCount >= FAILED_LOGIN_LIMIT) {
      data.lockedUntil = new Date(Date.now() + LOCKOUT_WINDOW_MS);
    }

    await this.prisma.user.update({ where: { id: userId }, data });
  }

  /**
   * Rotation + replay detection (FR-004, architecture §6.1).
   * If the presented token hash matches an ALREADY-revoked row, that's a signal
   * the token was stolen and reused — revoke every refresh token for that user.
   */
  async refresh(rawToken: string): Promise<AuthResult> {
    const tokenHash = hashToken(rawToken);
    const existing = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!existing) {
      throw new UnauthorizedException({ code: ErrorCode.TOKEN_INVALID, message: 'Invalid refresh token.' });
    }

    if (existing.revokedAt) {
      // Replay of an already-rotated token — treat as compromise, nuke every session.
      await this.prisma.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException({
        code: ErrorCode.TOKEN_INVALID,
        message: 'Invalid refresh token.',
      });
    }

    if (existing.expiresAt < new Date()) {
      throw new UnauthorizedException({ code: ErrorCode.TOKEN_EXPIRED, message: 'Refresh token expired.' });
    }

    const user = await this.prisma.user.findUnique({ where: { id: existing.userId } });
    if (!user) {
      throw new UnauthorizedException({ code: ErrorCode.TOKEN_INVALID, message: 'Invalid refresh token.' });
    }

    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    return this.issueSession(user.id, user.email, user.role, user.name, existing.id);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const tokenHash = hashToken(rawToken);

    // Revoking a token that's already revoked/missing is a harmless no-op.
    const existing = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    // Chunk 6: AuthModule never imports EventsGateway directly (architecture §5.1)
    // — it emits this event, and the gateway subscribes and disconnects the sockets.
    if (existing) {
      this.eventEmitter.emit(AppEvents.AUTH_SESSIONS_REVOKED, {
        userId: existing.userId,
      } satisfies AuthSessionsRevokedEvent);
    }
  }

  private async issueSession(
    userId: string,
    email: string,
    role: UserRole,
    name: string,
    rotatedFromId?: string,
  ): Promise<AuthResult> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });

    // Volunteers and supervisors are both city-scoped only — domain no longer
    // gates case-queue or supervision visibility for either role, so scope
    // always carries an empty domains list regardless of role.
    const scope = {
      cities: role === UserRole.supervisor ? user.supervisedCities : user.assignedCity ? [user.assignedCity] : [],
      domains: [],
    };

    const payload: AccessTokenPayload = { sub: userId, role, scope };
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET', { infer: true }),
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN', { infer: true }),
    });

    const rawRefreshToken = randomBytes(32).toString('hex');
    const refreshTokenHash = hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: refreshTokenHash,
        expiresAt,
        rotatedFromId,
      },
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: { id: userId, email, role, name },
    };
  }
}

export function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}
