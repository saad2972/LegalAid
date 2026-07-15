// Mirrors packages/database/prisma/schema.prisma enums exactly (same string values).
// This file must never import from @prisma/client — packages/shared is imported by the
// future frontend, which must never see Prisma types.

export const UserRole = {
  citizen: 'citizen',
  volunteer: 'volunteer',
  supervisor: 'supervisor',
  admin: 'admin',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const LegalDomain = {
  family: 'family',
  tenancy: 'tenancy',
  employment: 'employment',
  immigration: 'immigration',
  other: 'other',
} as const;
export type LegalDomain = (typeof LegalDomain)[keyof typeof LegalDomain];

export const Urgency = {
  low: 'low',
  medium: 'medium',
  high: 'high',
} as const;
export type Urgency = (typeof Urgency)[keyof typeof Urgency];

export const CaseStatus = {
  NEW: 'NEW',
  TRIAGED: 'TRIAGED',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  AWAITING_CITIZEN: 'AWAITING_CITIZEN',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;
export type CaseStatus = (typeof CaseStatus)[keyof typeof CaseStatus];

export const CaseOutcome = {
  favourable: 'favourable',
  unfavourable: 'unfavourable',
  withdrawn: 'withdrawn',
} as const;
export type CaseOutcome = (typeof CaseOutcome)[keyof typeof CaseOutcome];

export const DocType = {
  id_document: 'id_document',
  court_letter: 'court_letter',
  contract: 'contract',
  other: 'other',
} as const;
export type DocType = (typeof DocType)[keyof typeof DocType];

export const ExtractionStatus = {
  pending: 'pending',
  success: 'success',
  failed: 'failed',
} as const;
export type ExtractionStatus = (typeof ExtractionStatus)[keyof typeof ExtractionStatus];

export const AppointmentStatus = {
  pending: 'pending',
  confirmed: 'confirmed',
  cancelled: 'cancelled',
  completed: 'completed',
} as const;
export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export const LetterStatus = {
  draft: 'draft',
  approved: 'approved',
  sent: 'sent',
} as const;
export type LetterStatus = (typeof LetterStatus)[keyof typeof LetterStatus];

export const AIFeature = {
  classify_query: 'classify_query',
  summarise_document: 'summarise_document',
  draft_letter: 'draft_letter',
  predict_outcome: 'predict_outcome',
} as const;
export type AIFeature = (typeof AIFeature)[keyof typeof AIFeature];

export const AICallStatus = {
  success: 'success',
  fallback: 'fallback',
  error: 'error',
} as const;
export type AICallStatus = (typeof AICallStatus)[keyof typeof AICallStatus];

export const ActorType = {
  user: 'user',
  system: 'system',
} as const;
export type ActorType = (typeof ActorType)[keyof typeof ActorType];

export const DocumentAccessAction = {
  view: 'view',
  download: 'download',
} as const;
export type DocumentAccessAction = (typeof DocumentAccessAction)[keyof typeof DocumentAccessAction];

export const ApplicationStatus = {
  pending: 'pending',
  approved: 'approved',
  rejected: 'rejected',
} as const;
export type ApplicationStatus = (typeof ApplicationStatus)[keyof typeof ApplicationStatus];
