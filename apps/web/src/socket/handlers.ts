import type { QueryClient } from '@tanstack/react-query';
import type { Socket } from 'socket.io-client';
import { queryKeys } from '@/api/queryKeys';
import { useUiStore } from '@/stores/uiStore';
import { toast } from '@/components/ui';
import type { CaseStatus, Message, AppNotification } from '@/types';

const STATUS_LABELS: Record<CaseStatus, string> = {
  NEW: 'New',
  TRIAGED: 'Triaged',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  AWAITING_CITIZEN: 'Awaiting response',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

interface CaseStateChangedPayload {
  caseId: string;
  fromStatus: CaseStatus;
  toStatus: CaseStatus;
}

interface MessageNewPayload {
  caseId: string;
  message: Message;
}

interface DocumentUploadedPayload {
  caseId: string;
}

interface NotificationNewPayload {
  notification: AppNotification;
}

interface AiFallbackPayload {
  caseId: string;
  active: boolean;
}

interface AppointmentReminderPayload {
  caseId: string;
  appointmentId: string;
  message: string;
}

export interface SocketHandlerEntry<T = unknown> {
  event: string;
  handler: (payload: T, queryClient: QueryClient) => void;
}

export const socketHandlers: SocketHandlerEntry[] = [
  {
    event: 'case:state_changed',
    handler: ((payload: CaseStateChangedPayload, queryClient: QueryClient) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.case(payload.caseId) });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      toast.info(`Case moved to ${STATUS_LABELS[payload.toStatus]}`, {
        description: `Previously ${STATUS_LABELS[payload.fromStatus]}`,
      });
    }) as SocketHandlerEntry['handler'],
  },
  {
    event: 'message:new',
    handler: ((payload: MessageNewPayload, queryClient: QueryClient) => {
      queryClient.setQueryData<{ items: Message[] }>(queryKeys.messages(payload.caseId), (old) => ({
        items: [...(old?.items ?? []), payload.message],
      }));
    }) as SocketHandlerEntry['handler'],
  },
  {
    event: 'document:uploaded',
    handler: ((payload: DocumentUploadedPayload, queryClient: QueryClient) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents(payload.caseId) });
    }) as SocketHandlerEntry['handler'],
  },
  {
    event: 'notification:new',
    handler: ((payload: NotificationNewPayload, queryClient: QueryClient) => {
      queryClient.setQueryData<{ items: AppNotification[]; unreadCount: number }>(
        queryKeys.notifications(),
        (old) => ({
          items: [payload.notification, ...(old?.items ?? [])],
          unreadCount: (old?.unreadCount ?? 0) + 1,
        }),
      );
    }) as SocketHandlerEntry['handler'],
  },
  {
    event: 'ai:fallback',
    handler: ((payload: AiFallbackPayload, queryClient: QueryClient) => {
      useUiStore.getState().setAiFallback(payload.caseId, payload.active);
      queryClient.invalidateQueries({ queryKey: queryKeys.case(payload.caseId) });
    }) as SocketHandlerEntry['handler'],
  },
  {
    event: 'appointment:reminder',
    handler: ((payload: AppointmentReminderPayload, queryClient: QueryClient) => {
      toast.info(payload.message);
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments(payload.caseId) });
    }) as SocketHandlerEntry['handler'],
  },
];

export function registerSocketHandlers(socket: Socket, queryClient: QueryClient): void {
  for (const { event, handler } of socketHandlers) {
    socket.on(event, (payload) => handler(payload, queryClient));
  }
}

export function unregisterSocketHandlers(socket: Socket): void {
  for (const { event } of socketHandlers) {
    socket.off(event);
  }
}

export interface CaseSubscribePayload {
  caseId: string;
}

export function subscribeToCase(socket: Socket, caseId: string): void {
  socket.emit('case:subscribe', { caseId } satisfies CaseSubscribePayload);
}

export function unsubscribeFromCase(socket: Socket, caseId: string): void {
  socket.emit('case:unsubscribe', { caseId } satisfies CaseSubscribePayload);
}
