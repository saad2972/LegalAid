export const Role = {
  CITIZEN: 'citizen',
  VOLUNTEER: 'volunteer',
  SUPERVISOR: 'supervisor',
  ADMIN: 'admin',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  isActive?: boolean;
  assignedDomains?: string[];
  assignedCity?: string | null;
  maxActiveCases?: number | null;
  /** Count of this volunteer's currently open (non-resolved/closed) assigned cases. null/undefined for non-volunteer roles. */
  activeCaseCount?: number | null;
  /** Lifetime count of this volunteer's resolved/closed cases. null/undefined for non-volunteer roles. */
  resolvedCaseCount?: number | null;
  /** Average days from claim to resolution across this volunteer's resolved cases. null/undefined for non-volunteer roles or no resolved cases yet. */
  avgResolutionDays?: number | null;
  supervisedCities?: string[];
  supervisedDomains?: string[];
  createdAt?: string;
  lastLoginAt?: string | null;
}

export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_LOCKED'
  | 'TOKEN_EXPIRED'
  | 'TOKEN_INVALID'
  | 'ROLE_INSUFFICIENT'
  | 'NOT_FOUND'
  | 'INVALID_STATE_TRANSITION'
  | 'VERSION_CONFLICT'
  | 'CASE_ALREADY_CLAIMED'
  | 'SLOT_CONFLICT'
  | 'CAPACITY_EXCEEDED'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'LETTER_IMMUTABLE'
  | 'RATE_LIMITED'
  | 'INTERNAL';

export interface ErrorEnvelope {
  statusCode: number;
  code: ErrorCode;
  message: string;
  requestId: string;
  timestamp: string;
  fieldErrors?: Record<string, string>;
}

export type CaseStatus =
  | 'NEW'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'AWAITING_CITIZEN'
  | 'RESOLVED'
  | 'CLOSED';

export type Urgency = 'low' | 'medium' | 'high';

export type CaseDomain = 'family' | 'tenancy' | 'employment' | 'immigration' | 'other';

export type AiStatus = 'triaged' | 'needs_review' | 'fallback';

export interface AiClassification {
  status: AiStatus;
  confidence?: number;
  rationale?: string;
}

export interface CaseStateHistoryEntry {
  id: string;
  status: CaseStatus;
  actorName: string;
  timestamp: string;
  reason?: string;
}

export interface Case {
  id: string;
  title: string;
  description: string;
  status: CaseStatus;
  domain: CaseDomain;
  urgency: Urgency;
  city: string;
  citizenName: string;
  assignedVolunteerName?: string;
  assignedVolunteerId?: string;
  /** Admin-only: supervisors whose supervisedCities/supervisedDomains cover this case. Undefined for non-admin viewers. */
  supervisorNames?: string[];
  outcome?: 'favourable' | 'unfavourable' | 'withdrawn';
  outcomeConfirmedAt?: string | null;
  classification?: AiClassification;
  stateHistory: CaseStateHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface Message {
  id: string;
  caseId: string;
  authorUserId: string;
  authorName: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export type ExtractionStatus = 'pending' | 'success' | 'failed';
export type DocumentType = 'id_document' | 'court_letter' | 'contract' | 'other';

// Mirrors the backend's DocumentAiSummaryDto (packages/shared/src/dto/document.dto.ts) exactly.
export interface DocumentSummary {
  summaryBullets: string[];
  deadlines: Array<{ date: string; description: string }>;
  urgentActionRequired: boolean;
  confidence: number;
}

// Mirrors the backend's DocumentDto (packages/shared/src/dto/document.dto.ts) exactly.
export interface CaseDocument {
  id: string;
  caseId: string;
  uploaderUserId: string;
  filenameOriginal: string;
  docType: DocumentType;
  createdAt: string;
  extractionStatus: ExtractionStatus;
  aiSummary: DocumentSummary | null;
  sizeBytes: number;
  mimeType: string;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

// Mirrors the backend's AppointmentDto (packages/shared/src/dto/appointment.dto.ts) exactly —
// there is no counterparty display name on the backend; derive one client-side from
// case-level data (citizenName / assignedVolunteerName) instead.
export interface Appointment {
  id: string;
  caseId: string;
  volunteerId: string;
  citizenId: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  notes: string | null;
  createdAt: string;
}

export interface UpcomingCitizenAppointment extends Appointment {
  caseTitle: string;
  volunteerName: string | null;
}

export interface UpcomingVolunteerAppointment extends Appointment {
  caseTitle: string;
  citizenName: string | null;
}

export type LetterStatus = 'draft' | 'sent';

export interface LetterSectionData {
  key: string;
  heading: string;
  content: string;
  readOnly?: boolean;
}

export interface Letter {
  id: string;
  caseId: string;
  status: LetterStatus;
  sections: LetterSectionData[];
  aiGenerated: boolean;
  aiModel?: string;
  aiPromptVersion?: string;
  approvedAt?: string;
  approvedByName?: string;
}

// Known notification types actually emitted by the backend today (see
// notifications-listener.ts). The backend maps these (and any future type) to a
// human-readable title/preview/href server-side, so the frontend just treats
// `type` as an opaque string for display/analytics purposes.
export type NotificationType = 'case_state_changed' | 'letter_sent' | 'ai_fallback' | (string & {});

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  preview?: string;
  createdAt: string;
  unread: boolean;
  href: string;
}

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface VolunteerApplication {
  id: string;
  fullName: string;
  email: string;
  barLicenseNumber: string;
  primaryDomain: CaseDomain | null;
  city: string;
  status: ApplicationStatus;
  submittedAt: string;
}

export interface ChartPoint {
  label: string;
  value: number;
}

export interface ReportsData {
  caseVolume: ChartPoint[];
  resolutionTime: ChartPoint[];
  outcomes: ChartPoint[];
  utilisation: Array<{ label: string; utilised: number; capacity: number }>;
}
