import { CaseOutcome, CaseStatus, LegalDomain, Urgency } from '../enums';

export interface CaseClassificationDto {
  domain: LegalDomain;
  urgency: Urgency;
  rationale: string;
  confidence: number;
}

export interface CaseDto {
  id: string;
  ownerUserId: string;
  assignedVolunteerId: string | null;
  domain: LegalDomain | null;
  urgency: Urgency | null;
  city: string;
  status: CaseStatus;
  title: string;
  description: string;
  outcome: CaseOutcome | null;
  outcomeNotes: string | null;
  outcomeConfirmedAt: string | null;
  classification: CaseClassificationDto | null;
  needsSupervisorReview: boolean;
  needsHumanTriage: boolean;
  resolvedAt: string | null;
  closedAt: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}
