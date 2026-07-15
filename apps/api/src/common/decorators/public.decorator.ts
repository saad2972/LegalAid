import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route as not requiring a logged-in user.
 * The auth guard (added in the Auth module) checks for this and skips itself.
 * Used now on /health, since there is no login system yet.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
