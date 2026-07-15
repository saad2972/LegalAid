import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Bell, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { getDisplayTimestamp } from '@/utils/dates';
import { IconButton, NotificationBell, SkeletonList, EmptyState } from '@/components/ui';
import type { NotificationItem } from '@/components/ui';
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead } from './hooks/useNotifications';

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const handleChange = () => setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return isMobile;
}

export function NotificationDropdown() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const { data, isLoading } = useNotifications();
  const markRead = useMarkNotificationRead();
  const { markAllRead } = useMarkAllNotificationsRead();

  const notifications: NotificationItem[] = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  function handleItemClick(notification: NotificationItem) {
    markRead.mutate(notification.id);
    navigate(notification.href);
    setMobileSheetOpen(false);
  }

  if (isMobile) {
    return (
      <Dialog.Root open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <Dialog.Trigger asChild>
          <IconButton variant="ghost" aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`} className="relative rounded-full">
            <Bell className="w-5 h-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger-solid text-white text-xs font-medium flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </IconButton>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/50 z-overlay data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out" />
          <Dialog.Content className="fixed inset-0 z-modal bg-surface-raised flex flex-col data-[state=open]:animate-fade-in">
            <div className="flex items-center justify-between h-16 px-4 border-b border-border">
              <Dialog.Title className="text-lg font-semibold text-content-primary">Notifications</Dialog.Title>
              <Dialog.Close asChild>
                <IconButton size="sm" aria-label="Close">
                  <X className="w-5 h-5" aria-hidden="true" />
                </IconButton>
              </Dialog.Close>
            </div>
            <div className="flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="p-4">
                  <SkeletonList rows={4} label="Loading notifications" />
                </div>
              ) : notifications.length === 0 ? (
                <EmptyState icon={Bell} title="You're all caught up." className="py-16" />
              ) : (
                <ul>
                  {notifications.map((notification) => {
                    const timestamp = getDisplayTimestamp(notification.createdAt);
                    return (
                    <li key={notification.id}>
                      <button
                        type="button"
                        data-unread={notification.unread}
                        onClick={() => handleItemClick(notification)}
                        className={cn(
                          'w-full text-left flex items-start gap-3 p-4 border-b border-border',
                          'hover:bg-surface-hover transition-colors duration-fast',
                          'data-[unread=true]:bg-brand-primary-subtle',
                        )}
                      >
                        {notification.unread && <span className="w-2 h-2 rounded-full bg-brand-primary mt-1.5 shrink-0" aria-hidden="true" />}
                        <div className="min-w-0">
                          <p className="text-sm text-content-primary">{notification.title}</p>
                          {notification.preview && <p className="text-xs text-content-secondary truncate mt-0.5">{notification.preview}</p>}
                          <p className="text-xs text-content-secondary mt-0.5" title={timestamp.title}>
                            {timestamp.display}
                          </p>
                        </div>
                      </button>
                    </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="p-3 border-t border-border">
              <button
                type="button"
                onClick={() => markAllRead()}
                className="w-full text-center text-sm font-medium text-content-link hover:text-content-link-hover hover:underline"
              >
                Mark all as read
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  return (
    <NotificationBell
      notifications={notifications}
      unreadCount={unreadCount}
      loading={isLoading}
      onItemClick={handleItemClick}
      onMarkAllRead={() => markAllRead()}
      onSeeAll={() => navigate('/notifications')}
    />
  );
}
