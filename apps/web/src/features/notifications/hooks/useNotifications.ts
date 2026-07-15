import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import * as notificationsApi from '../api/notifications';

// 30s poll is a fallback in case the WS connection drops — WS push (notification:new)
// is the primary channel and keeps this query fresh without waiting on the interval.
export function useNotifications() {
  return useQuery({
    queryKey: queryKeys.notifications(),
    queryFn: notificationsApi.listNotifications,
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markNotificationRead,
    onSuccess: (_data, id) => {
      queryClient.setQueryData<notificationsApi.NotificationListResult>(queryKeys.notifications(), (old) => {
        if (!old) return old;
        return {
          items: old.items.map((n) => (n.id === id ? { ...n, unread: false } : n)),
          unreadCount: Math.max(0, old.unreadCount - 1),
        };
      });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const markRead = useMarkNotificationRead();

  return {
    markAllRead: async () => {
      const current = queryClient.getQueryData<notificationsApi.NotificationListResult>(queryKeys.notifications());
      const unread = current?.items.filter((n) => n.unread) ?? [];
      await Promise.all(unread.map((n) => markRead.mutateAsync(n.id)));
    },
  };
}
