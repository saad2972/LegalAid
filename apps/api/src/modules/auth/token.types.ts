import { UserRole } from '@legalaid/shared';

// Access token payload — exactly PRD §3.4. Signed with JWT_ACCESS_SECRET, 15 min.
export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  scope: {
    cities: string[];
    domains: string[];
  };
}
