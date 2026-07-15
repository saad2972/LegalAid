import type { ReactNode } from 'react';
import * as RadixDropdownMenu from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/cn';

export interface DropdownMenuProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
  contentClassName?: string;
}

export function DropdownMenu({ trigger, children, align = 'end', contentClassName }: DropdownMenuProps) {
  return (
    <RadixDropdownMenu.Root>
      <RadixDropdownMenu.Trigger asChild>{trigger}</RadixDropdownMenu.Trigger>
      <RadixDropdownMenu.Portal>
        <RadixDropdownMenu.Content
          align={align}
          sideOffset={8}
          className={cn(
            'z-dropdown min-w-[220px] bg-surface-raised border border-border rounded-lg shadow-md py-1',
            'data-[state=open]:animate-scale-in',
            contentClassName,
          )}
        >
          {children}
        </RadixDropdownMenu.Content>
      </RadixDropdownMenu.Portal>
    </RadixDropdownMenu.Root>
  );
}

export function DropdownMenuItem({
  className,
  children,
  ...props
}: RadixDropdownMenu.DropdownMenuItemProps) {
  return (
    <RadixDropdownMenu.Item
      className={cn(
        'flex items-center gap-2 px-3 py-2 text-sm text-content-body cursor-pointer',
        'hover:bg-surface-hover focus-visible:outline-none focus-visible:bg-surface-hover',
        'data-[disabled]:opacity-50 data-[disabled]:pointer-events-none',
        className,
      )}
      {...props}
    >
      {children}
    </RadixDropdownMenu.Item>
  );
}

export function DropdownMenuSeparator({ className, ...props }: RadixDropdownMenu.DropdownMenuSeparatorProps) {
  return <RadixDropdownMenu.Separator className={cn('h-px bg-border my-1', className)} {...props} />;
}

export function DropdownMenuLabel({ className, children, ...props }: RadixDropdownMenu.DropdownMenuLabelProps) {
  return (
    <RadixDropdownMenu.Label
      className={cn('px-3 py-2 text-xs font-medium text-content-secondary uppercase tracking-wide', className)}
      {...props}
    >
      {children}
    </RadixDropdownMenu.Label>
  );
}
