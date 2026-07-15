import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { PageHeader, SkeletonList, EmptyState, Card, Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { getDisplayTimestamp } from '@/utils/dates';
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead } from './hooks/useNotifications';
import type { AppNotification } from '@/types';

export default function NotificationCentrePage() {
  const navigate = useNavigate();
  const { data, isLoading } = useNotifications();
  const markRead = useMarkNotificationRead();
  const { markAllRead } = useMarkAllNotificationsRead();

  const notifications = data?.items ?? [];

  function handleClick(notification: AppNotification) {
    markRead.mutate(notification.id);
    navigate(notification.href);
  }

  return (
    <div>
      <PageHeader title="Notifications" />

      <div className="flex items-center justify-between gap-4 mb-4">
        <p className="text-sm text-content-secondary">Stay up to date with case activity and system alerts.</p>
        <Button variant="secondary" onClick={() => markAllRead()}>
          Mark all as read
        </Button>
      </div>

      {isLoading && <SkeletonList rows={5} label="Loading notifications" />}

      {!isLoading && notifications.length === 0 && <EmptyState icon={Bell} title="You have no notifications" />}

      {!isLoading && notifications.length > 0 && (
        <Card className="p-0 divide-y divide-border">
          {notifications.map((notification) => {
            const timestamp = getDisplayTimestamp(notification.createdAt);
            return (
              <button
                key={notification.id}
                type="button"
                data-unread={notification.unread}
                onClick={() => handleClick(notification)}
                className={cn(
                  'w-full text-left flex items-start gap-3 p-4',
                  'hover:bg-surface-hover transition-colors duration-fast',
                  'data-[unread=true]:bg-brand-primary-subtle',
                )}
              >
                {notification.unread && <span className="w-2 h-2 rounded-full bg-brand-primary mt-1.5 shrink-0" aria-hidden="true" />}
                <div className="min-w-0">
                  <p className="text-sm text-content-primary">{notification.title}</p>
                  {notification.preview && <p className="text-xs text-content-secondary mt-0.5">{notification.preview}</p>}
                  <p className="text-xs text-content-secondary mt-0.5" title={timestamp.title}>
                    {timestamp.display}
                  </p>
                </div>
              </button>
            );
          })}
        </Card>
      )}
    </div>
  );
}
