import type { ComponentType, ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center py-16 px-4', className)}>
      <Icon className="w-12 h-12 text-content-secondary mb-4" aria-hidden="true" />
      <h3 className="text-lg font-semibold text-content-primary mb-2">{title}</h3>
      {description && <p className="text-sm text-content-body max-w-sm mb-6">{description}</p>}
      {action}
    </div>
  );
}
