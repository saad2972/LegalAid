import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { PageHeaderPortal } from '@/components/layout/PageHeaderSlot';

export interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

/** Portals into the persistent dashboard top bar (see AppShell) so the title stays visible while page content scrolls. */
export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <PageHeaderPortal>
      <div className={cn('flex items-center justify-between gap-4 min-w-0', className)}>
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-content-primary truncate">{title}</h1>
          {description && <p className="text-xs text-content-secondary truncate">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </PageHeaderPortal>
  );
}
