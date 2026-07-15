import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * NFR-S12 blanket rate limit. Tracks by user id when the request is already
 * authenticated (so one legitimate user's traffic doesn't get lumped with
 * everyone behind the same office/NAT IP), otherwise by IP. This is a secondary
 * safety net — the real brute-force defense on login is the DB-backed lockout
 * in AuthService (FR-010), not this guard.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    return req.user?.userId ?? req.ip;
  }
}
