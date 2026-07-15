import { LegalDomain, UserRole } from '../enums';

// Safe shape only — never includes passwordHash or any token hash.
export interface UserDto {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  phone: string | null;
  isActive: boolean;
  assignedDomains: LegalDomain[];
  assignedCity: string | null;
  maxActiveCases: number | null;
  supervisedCities: string[];
  supervisedDomains: LegalDomain[];
  createdAt: string;
  lastLoginAt: string | null;
  /** Count of this volunteer's currently open (non-resolved/closed) assigned cases. null for non-volunteer roles. */
  activeCaseCount: number | null;
  /** Lifetime count of this volunteer's resolved/closed cases. null for non-volunteer roles. */
  resolvedCaseCount: number | null;
  /** Average days from claim (createdAt) to resolution across this volunteer's resolved cases. null for non-volunteer roles or no resolved cases yet. */
  avgResolutionDays: number | null;
}
