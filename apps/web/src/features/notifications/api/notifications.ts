import { apiClient } from '@/api/client';
import type { AppNotification } from '@/types';

export interface NotificationListResult {
  items: AppNotification[];
  unreadCount: number;
}

export function listNotifications(): Promise<NotificationListResult> {
  return apiClient.get<NotificationListResult>('/notifications').then((res) => res.data);
}

export function markNotificationRead(id: string): Promise<void> {
  return apiClient.post(`/notifications/${id}/read`).then(() => undefined);
}
