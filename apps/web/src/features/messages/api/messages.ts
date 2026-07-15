import { apiClient } from '@/api/client';
import type { Message } from '@/types';

export interface MessageListResult {
  items: Message[];
}

export function listMessages(caseId: string): Promise<MessageListResult> {
  return apiClient.get<MessageListResult>(`/cases/${caseId}/messages`).then((res) => res.data);
}

export function listMessagesSince(caseId: string, sinceTs: string): Promise<MessageListResult> {
  return apiClient.get<MessageListResult>(`/cases/${caseId}/messages/since`, { params: { ts: sinceTs } }).then((res) => res.data);
}

export interface SendMessageBody {
  body: string;
  isInternal: boolean;
}

export function sendMessage(caseId: string, body: SendMessageBody): Promise<Message> {
  return apiClient.post<Message>(`/cases/${caseId}/messages`, body).then((res) => res.data);
}
