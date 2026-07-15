import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AppThrottlerGuard } from '../../common/guards/app-throttler.guard';

@Module({
  imports: [
    JwtModule.register({}), // secret/expiry passed explicitly per sign/verify call
    ThrottlerModule.forRoot([
      // NFR-S12 blanket protection; per-account lockout (FR-010) is the real
      // brute-force defense on /auth/login — this is a secondary safety net.
      { name: 'default', ttl: 60_000, limit: 100 },
    ]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    // Order matters: JwtAuthGuard runs first so req.user is set before the
    // throttler guard reads it, then RolesGuard, then the throttler itself.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
