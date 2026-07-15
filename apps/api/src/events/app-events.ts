import { CaseStatus } from '@legalaid/shared';

/**
 * Typed internal event names + payloads (architecture §5.4). Domain modules
 * emit these via @nestjs/event-emitter; nothing listens yet (the WS gateway
 * and notifications module are Chunks 6/11) — emitting now costs nothing and
 * means those chunks only need to add a listener, never touch this code.
 */
export const AppEvents = {
  CASE_STATE_CHANGED: 'case.state_changed',
  CASE_ASSIGNED: 'case.assigned',
  MESSAGE_CREATED: 'message.created',
  AUTH_SESSIONS_REVOKED: 'auth.sessions_revoked',
  DOCUMENT_UPLOADED: 'document.uploaded',
  DOCUMENT_EXTRACTED: 'document.extracted',
  APPOINTMENT_CREATED: 'appointment.created',
  LETTER_APPROVED_SENT: 'letter.approved_sent',
} as const;

export interface CaseStateChangedEvent {
  caseId: string;
  from: CaseStatus | null;
  to: CaseStatus;
  actorUserId?: string;
  occurredAt: Date;
  caseOwnerId: string;
  assignedVolunteerId?: string | null;
}

export interface CaseAssignedEvent {
  caseId: string;
  volunteerId: string;
  previousVolunteerId?: string | null;
  caseOwnerId: string;
  caseTitle: string;
  volunteerName: string;
}

export interface MessageCreatedEvent {
  caseId: string;
  messageId: string;
  authorUserId: string;
  isInternal: boolean;
  caseOwnerId: string;
  assignedVolunteerId: string | null;
}

// Emitted by AuthService.logout() (Chunk 3's TODO) so the gateway can disconnect
// every socket belonging to this user, without AuthModule importing the gateway.
export interface AuthSessionsRevokedEvent {
  userId: string;
}

export interface DocumentUploadedEvent {
  caseId: string;
  documentId: string;
  uploaderUserId: string;
  caseOwnerId: string;
  assignedVolunteerId: string | null;
}

// status is always 'success' or 'failed' — a document row never stays
// pending forever, so there's nothing else for a listener to react to.
export interface DocumentExtractedEvent {
  documentId: string;
  status: 'success' | 'failed';
}

export interface AppointmentCreatedEvent {
  appointmentId: string;
  caseId: string;
  volunteerId: string;
  citizenId: string;
  startsAt: Date;
}
