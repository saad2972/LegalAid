import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';

export const ROLES_KEY = 'roles';

/**
 * Restricts a route to the listed roles. Checked by RolesGuard.
 * If a route has no @Roles() at all, any authenticated role is allowed through.
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
