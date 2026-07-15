// Error code union for the global error envelope (architecture §7.2, §9.1).
// EMAIL_NOT_VERIFIED is intentionally omitted — this backend has no email verification flow.

export const ErrorCode = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  ROLE_INSUFFICIENT: 'ROLE_INSUFFICIENT',
  NOT_FOUND: 'NOT_FOUND',
  INVALID_STATE_TRANSITION: 'INVALID_STATE_TRANSITION',
  VERSION_CONFLICT: 'VERSION_CONFLICT',
  CASE_ALREADY_CLAIMED: 'CASE_ALREADY_CLAIMED',
  SLOT_CONFLICT: 'SLOT_CONFLICT',
  CAPACITY_EXCEEDED: 'CAPACITY_EXCEEDED',
  USER_HAS_ACTIVE_CASES: 'USER_HAS_ACTIVE_CASES',
  UNSUPPORTED_FILE_TYPE: 'UNSUPPORTED_FILE_TYPE',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  LETTER_IMMUTABLE: 'LETTER_IMMUTABLE',
  RATE_LIMITED: 'RATE_LIMITED',
  APPLICATION_NOT_PENDING: 'APPLICATION_NOT_PENDING',
  SELF_DELETE_FORBIDDEN: 'SELF_DELETE_FORBIDDEN',
  INTERNAL: 'INTERNAL',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

// Shape returned by AllExceptionsFilter for every error response (architecture §7.2).
export interface ErrorEnvelope {
  statusCode: number;
  code: ErrorCode;
  message: string;
  requestId: string;
  timestamp: string;
}
