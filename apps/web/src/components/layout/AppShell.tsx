import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { useQueryClient } from '@tanstack/react-query';
import { Scale, Menu, LogOut, X } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useLogout } from '@/features/auth/hooks/useAuth';
import { bindSocketQueryClient } from '@/socket';
import { NotificationDropdown } from '@/features/notifications/NotificationDropdown';
import { Avatar, OfflineBanner } from '@/components/ui';
import { PageHeaderSlotProvider } from './PageHeaderSlot';
import { cn } from '@/lib/cn';
import { Role } from '@/types';

interface NavItem {
  label: string;
  to: string;
}

const NAV_ITEMS_BY_ROLE: Record<Role, NavItem[]> = {
  [Role.CITIZEN]: [
    { label: 'Dashboard', to: '/dashboard' },
    { label: 'My Cases', to: '/cases' },
  ],
  [Role.VOLUNTEER]: [
    { label: 'Dashboard', to: '/dashboard' },
    { label: 'Citizen Cases', to: '/citizen-cases' },
    { label: 'My Cases', to: '/cases' },
    { label: 'Availability', to: '/availability' },
  ],
  [Role.SUPERVISOR]: [
    { label: 'Dashboard', to: '/dashboard' },
    { label: 'Cases', to: '/cases' },
    { label: 'Volunteers', to: '/volunteers' },
    { label: 'Applications', to: '/applications' },
    { label: 'Reports', to: '/reports' },
  ],
  [Role.ADMIN]: [
    { label: 'Dashboard', to: '/dashboard' },
    { label: 'User Management', to: '/users' },
    { label: 'Case Directory', to: '/cases' },
    { label: 'Volunteer Roster', to: '/volunteers' },
    { label: 'Applications', to: '/applications' },
    { label: 'Reports & Analytics', to: '/reports' },
  ],
};

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return cn(
    'block px-3 py-2 rounded-md text-sm font-medium transition-colors duration-fast',
    isActive ? 'text-brand-primary bg-brand-primary-subtle' : 'text-content-body hover:bg-surface-hover',
  );
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} className={navLinkClassName} onClick={onNavigate}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  const user = useAuthStore((state) => state.user);
  const logout = useLogout();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    bindSocketQueryClient(queryClient);
  }, [queryClient]);

  if (!user) return null;

  const navItems = NAV_ITEMS_BY_ROLE[user.role];

  return (
    <div className="h-screen bg-surface-page flex overflow-hidden">
      {/* Desktop sidebar — locked in place, only its own nav list scrolls if it overflows */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-border md:bg-surface-raised md:sticky md:top-0 md:h-screen md:shrink-0">
        <div className="flex items-center gap-2 px-6 h-16 border-b border-border shrink-0">
          <Scale className="w-6 h-6 text-brand-primary" aria-hidden="true" />
          <span className="text-lg font-semibold text-content-primary">LegalAid</span>
        </div>
        <div className="flex-1 px-3 py-4 overflow-y-auto">
          <NavLinks items={navItems} />
        </div>
        <div className="px-3 py-4 border-t border-border space-y-2 shrink-0">
          <div className="flex items-center gap-2 px-3 py-2">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-content-primary truncate">{user.name}</p>
              <p className="text-xs text-content-secondary capitalize">{user.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => logout.mutate()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-content-body hover:bg-surface-hover"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      <PageHeaderSlotProvider>
        {(headerSlot) => (
          <div className="flex-1 flex flex-col min-w-0 h-screen">
            {/* Mobile top bar */}
            <header className="md:hidden h-16 px-4 flex items-center justify-between border-b border-border bg-surface-raised shrink-0 z-header gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="p-2 -ml-2 rounded-md hover:bg-surface-hover shrink-0"
              >
                <Menu className="w-6 h-6" aria-hidden="true" />
              </button>
              {headerSlot}
              <div className="flex items-center gap-1 shrink-0">
                <NotificationDropdown />
                <Avatar name={user.name} size="sm" />
              </div>
            </header>

            {/* Desktop top bar — persistent; page title portals in via PageHeader, only body below scrolls */}
            <header className="hidden md:flex h-16 px-8 items-center justify-between border-b border-border bg-surface-raised shrink-0 z-header gap-4">
              {headerSlot}
              <div className="flex items-center gap-2 shrink-0">
                <NotificationDropdown />
              </div>
            </header>

            <OfflineBanner />

            <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
              <Outlet />
            </main>
          </div>
        )}
      </PageHeaderSlotProvider>

      {/* Mobile nav drawer */}
      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-overlay data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out" />
          <Dialog.Content className="fixed left-0 top-0 h-full w-72 bg-surface-raised z-modal flex flex-col data-[state=open]:animate-slide-in-up">
            <div className="flex items-center justify-between h-16 px-6 border-b border-border">
              <Dialog.Title className="flex items-center gap-2 text-lg font-semibold text-content-primary">
                <Scale className="w-6 h-6 text-brand-primary" aria-hidden="true" />
                LegalAid
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" aria-label="Close navigation menu" className="p-2 rounded-md hover:bg-surface-hover">
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <div className="flex-1 px-3 py-4">
              <NavLinks items={navItems} onNavigate={() => setDrawerOpen(false)} />
            </div>
            <div className="px-3 py-4 border-t border-border">
              <button
                type="button"
                onClick={() => logout.mutate()}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-content-body hover:bg-surface-hover"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Log out
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
