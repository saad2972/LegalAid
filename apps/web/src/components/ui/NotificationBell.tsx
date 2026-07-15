import * as RadixDropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, Inbox } from 'lucide-react';
import { getDisplayTimestamp } from '@/utils/dates';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';
import { SkeletonList } from './Skeleton';
import { EmptyState } from './EmptyState';

export interface NotificationItem {
  id: string;
  title: string;
  preview?: string;
  createdAt: string;
  unread: boolean;
  href: string;
}

export interface NotificationBellProps {
  notifications: NotificationItem[];
  unreadCount: number;
  loading?: boolean;
  onItemClick: (notification: NotificationItem) => void;
  onMarkAllRead: () => void;
  onSeeAll: () => void;
}

export function NotificationBell({
  notifications,
  unreadCount,
  loading,
  onItemClick,
  onMarkAllRead,
  onSeeAll,
}: NotificationBellProps) {
  return (
    <RadixDropdownMenu.Root>
      <RadixDropdownMenu.Trigger asChild>
        <IconButton variant="ghost" aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`} className="relative rounded-full">
          <Bell className="w-5 h-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger-solid text-white text-xs font-medium flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </IconButton>
      </RadixDropdownMenu.Trigger>
      <RadixDropdownMenu.Portal>
        <RadixDropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-dropdown w-96 bg-surface-raised border border-border rounded-lg shadow-md data-[state=open]:animate-scale-in"
        >
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h3 className="text-sm font-semibold text-content-primary">Notifications</h3>
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-medium text-content-link hover:text-content-link-hover hover:underline"
            >
              Mark all read
            </button>
          </div>

          {loading ? (
            <div className="p-4">
              <SkeletonList rows={3} label="Loading notifications" />
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState icon={Inbox} title="You're all caught up." className="py-10" />
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {notifications.slice(0, 10).map((notification) => {
                const timestamp = getDisplayTimestamp(notification.createdAt);
                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      data-unread={notification.unread}
                      onClick={() => onItemClick(notification)}
                      className={cn(
                        'w-full text-left flex items-start gap-3 p-4 border-b border-border last:border-0',
                        'hover:bg-surface-hover cursor-pointer transition-colors duration-fast',
                        'data-[unread=true]:bg-brand-primary-subtle',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary',
                      )}
                    >
                      {notification.unread && (
                        <span className="w-2 h-2 rounded-full bg-brand-primary mt-1.5 shrink-0" aria-hidden="true" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-content-primary truncate">{notification.title}</p>
                        {notification.preview && (
                          <p className="text-xs text-content-secondary truncate mt-0.5">{notification.preview}</p>
                        )}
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

          <div className="p-3 border-t border-border">
            <button
              type="button"
              onClick={onSeeAll}
              className="w-full text-center text-sm font-medium text-content-link hover:text-content-link-hover hover:underline"
            >
              See all notifications
            </button>
          </div>
        </RadixDropdownMenu.Content>
      </RadixDropdownMenu.Portal>
    </RadixDropdownMenu.Root>
  );
}
