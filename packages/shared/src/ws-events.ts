// WebSocket event name constants + payload types (architecture §5.5, §7.4).
// Import these constants everywhere instead of typing event name strings by hand,
// so client and server can never drift on spelling (e.g. "case:state_changed" vs "case_state_changed").

import { AIFeature, CaseStatus } from './enums';
import { DocumentDto, MessageDto, NotificationDto } from './dto';

// Client → server
export const WS_CLIENT_EVENTS = {
  CASE_SUBSCRIBE: 'case:subscribe',
  CASE_UNSUBSCRIBE: 'case:unsubscribe',
} as const;

export interface CaseSubscribePayload {
  caseId: string;
}

export interface CaseUnsubscribePayload {
  caseId: string;
}

// Server → client
export const WS_SERVER_EVENTS = {
  CASE_STATE_CHANGED: 'case:state_changed',
  MESSAGE_NEW: 'message:new',
  DOCUMENT_UPLOADED: 'document:uploaded',
  NOTIFICATION_NEW: 'notification:new',
  APPOINTMENT_REMINDER: 'appointment:reminder',
  AI_FALLBACK: 'ai:fallback',
} as const;

export interface CaseStateChangedPayload {
  caseId: string;
  from: CaseStatus | null;
  to: CaseStatus;
  actorUserId?: string;
  occurredAt: string;
}

export interface MessageNewPayload {
  caseId: string;
  message: MessageDto;
}

export interface DocumentUploadedPayload {
  caseId: string;
  document: DocumentDto;
}

export interface NotificationNewPayload {
  notification: NotificationDto;
}

export interface AppointmentReminderPayload {
  appointmentId: string;
  caseId: string;
  startsAt: string;
  offset: '24h' | '1h';
}

export interface AiFallbackPayload {
  caseId?: string;
  feature: AIFeature;
  reasonCode: string;
}

// Kept for reference in case future code wants a strict payload-by-event map
// (e.g. socket.io-client's typed event emitter generics).
export interface ServerToClientEvents {
  [WS_SERVER_EVENTS.CASE_STATE_CHANGED]: (payload: CaseStateChangedPayload) => void;
  [WS_SERVER_EVENTS.MESSAGE_NEW]: (payload: MessageNewPayload) => void;
  [WS_SERVER_EVENTS.DOCUMENT_UPLOADED]: (payload: DocumentUploadedPayload) => void;
  [WS_SERVER_EVENTS.NOTIFICATION_NEW]: (payload: NotificationNewPayload) => void;
  [WS_SERVER_EVENTS.APPOINTMENT_REMINDER]: (payload: AppointmentReminderPayload) => void;
  [WS_SERVER_EVENTS.AI_FALLBACK]: (payload: AiFallbackPayload) => void;
}

export interface ClientToServerEvents {
  [WS_CLIENT_EVENTS.CASE_SUBSCRIBE]: (payload: CaseSubscribePayload) => void;
  [WS_CLIENT_EVENTS.CASE_UNSUBSCRIBE]: (payload: CaseUnsubscribePayload) => void;
}
