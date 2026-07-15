import type { ReactNode } from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { cn } from '@/lib/cn';

export const Tabs = RadixTabs.Root;

export function TabsList({ className, children, ...props }: RadixTabs.TabsListProps) {
  return (
    <RadixTabs.List
      className={cn('flex items-center gap-1 border-b border-border overflow-x-auto scrollbar-hidden', className)}
      {...props}
    >
      {children}
    </RadixTabs.List>
  );
}

export interface TabsTriggerProps extends RadixTabs.TabsTriggerProps {
  badge?: ReactNode;
}

export function TabsTrigger({ className, children, badge, ...props }: TabsTriggerProps) {
  return (
    <RadixTabs.Trigger
      className={cn(
        'px-4 py-3 text-sm font-medium text-content-secondary whitespace-nowrap',
        'border-b-2 border-transparent -mb-px',
        'hover:text-content-primary hover:border-border-strong',
        'data-[state=active]:text-brand-primary data-[state=active]:border-brand-primary',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:rounded-t-md',
        'transition-colors duration-fast',
        className,
      )}
      {...props}
    >
      {children}
      {badge && (
        <span className="ml-2 min-w-[20px] h-5 px-1.5 rounded-full bg-danger-solid text-content-inverse text-xs font-medium inline-flex items-center justify-center">
          {badge}
        </span>
      )}
    </RadixTabs.Trigger>
  );
}

export function TabsContent({ className, children, ...props }: RadixTabs.TabsContentProps) {
  return (
    <RadixTabs.Content
      className={cn(
        'pt-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:rounded-md',
        className,
      )}
      {...props}
    >
      {children}
    </RadixTabs.Content>
  );
}
