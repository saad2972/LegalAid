import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
  scope: {
    cities: string[];
    domains: string[];
  };
}

/**
 * Pulls the {userId, role, scope} that JwtAuthGuard attached to the request
 * so controller methods can just declare @CurrentUser() user: AuthenticatedUser.
 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
