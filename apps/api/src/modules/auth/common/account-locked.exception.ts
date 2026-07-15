import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '@legalaid/shared';

/**
 * FR-010: 429 with Retry-After. Carries the retry delay so the controller
 * can set the actual `Retry-After` HTTP header (the error envelope alone
 * can't set response headers).
 */
export class AccountLockedException extends HttpException {
  constructor(public readonly retryAfterSeconds: number) {
    super(
      {
        code: ErrorCode.ACCOUNT_LOCKED,
        message: 'Too many failed login attempts. Please try again later.',
        retryAfterSeconds,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
