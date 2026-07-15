import { ApplicationStatus, LegalDomain } from '../enums';

// Safe shape only — never includes passwordHash.
export interface VolunteerApplicationDto {
  id: string;
  fullName: string;
  email: string;
  barLicenseNumber: string;
  primaryDomain: LegalDomain | null;
  city: string;
  status: ApplicationStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  submittedAt: string;
}
