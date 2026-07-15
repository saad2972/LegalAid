import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { ErrorCode } from '@legalaid/shared';
import { randomUUID } from 'crypto';

/**
 * Turns every thrown error into the one error shape the whole API promises
 * (architecture §7.2): {statusCode, code, message, requestId, timestamp}.
 * Controllers/services throw normal Nest exceptions with a `code` in the
 * response body (e.g. new ConflictException({ code: 'VERSION_CONFLICT' }));
 * this filter fills in whatever is missing and never leaks raw internals.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const requestId = randomUUID();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ErrorCode.INTERNAL;
    let message = 'Something went wrong. Please try again.';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();

      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const b = body as Record<string, unknown>;
        message = typeof b.message === 'string' ? b.message : message;
        // class-validator ValidationPipe puts an array of strings on `message`
        if (Array.isArray(b.message)) {
          message = b.message.join('; ');
        }
        code = typeof b.code === 'string' ? b.code : defaultCodeForStatus(statusCode);

        // FR-010: lockout and throttler both need a real Retry-After header, not just a body field.
        if (typeof b.retryAfterSeconds === 'number') {
          response.setHeader('Retry-After', String(b.retryAfterSeconds));
        }
      } else {
        code = defaultCodeForStatus(statusCode);
      }

      if (statusCode === HttpStatus.TOO_MANY_REQUESTS && !response.getHeader('Retry-After')) {
        response.setHeader('Retry-After', '60');
      }
    } else {
      // Unknown/unexpected error — log full detail server-side, never to the client.
      this.logger.error(exception instanceof Error ? exception.stack : exception);
    }

    response.status(statusCode).json({
      statusCode,
      code,
      message,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }
}

function defaultCodeForStatus(statusCode: number): string {
  switch (statusCode) {
    case HttpStatus.BAD_REQUEST:
      return ErrorCode.VALIDATION_FAILED;
    case HttpStatus.UNAUTHORIZED:
      return ErrorCode.INVALID_CREDENTIALS;
    case HttpStatus.FORBIDDEN:
      return ErrorCode.ROLE_INSUFFICIENT;
    case HttpStatus.NOT_FOUND:
      return ErrorCode.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ErrorCode.VERSION_CONFLICT;
    case HttpStatus.TOO_MANY_REQUESTS:
      return ErrorCode.RATE_LIMITED;
    default:
      return ErrorCode.INTERNAL;
  }
}
