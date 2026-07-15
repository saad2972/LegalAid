import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode, UserRole } from '@legalaid/shared';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Coarse role check (FR-008). Row-level scope (e.g. "this supervisor's city")
 * is a separate concern enforced in each module's service code, not here.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !requiredRoles.includes(user.role)) {
      throw new ForbiddenException({
        code: ErrorCode.ROLE_INSUFFICIENT,
        message: 'You do not have permission to perform this action.',
      });
    }

    return true;
  }
}
