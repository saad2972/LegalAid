import { AxiosError } from 'axios';
import type { ErrorEnvelope } from '@/types';

/** Extracts the typed error envelope from an axios error response (Arch §7.2 shape). */
export function getErrorEnvelope(error: unknown): ErrorEnvelope | null {
  if (error instanceof AxiosError && error.response?.data) {
    return error.response.data as ErrorEnvelope;
  }
  return null;
}

/** Reads the `Retry-After` header (seconds) off a 429 response, e.g. ACCOUNT_LOCKED. */
export function getRetryAfterSeconds(error: unknown): number | null {
  if (error instanceof AxiosError) {
    const header = error.response?.headers['retry-after'];
    if (header) {
      const seconds = Number(header);
      return Number.isNaN(seconds) ? null : seconds;
    }
  }
  return null;
}
