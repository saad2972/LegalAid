import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase();
  return (parts[0]!.charAt(0) + parts[parts.length - 1]!.charAt(0)).toUpperCase();
}

export interface AvatarProps {
  name: string;
  size?: 'sm' | 'md';
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-sm',
};

export function Avatar({ name, size = 'md', className }: AvatarProps) {
  return (
    <span
      className={cn(
        'rounded-full bg-brand-primary-muted text-brand-primary flex items-center justify-center font-medium shrink-0',
        sizeClasses[size],
        className,
      )}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

export interface UserChipProps {
  name: string;
  icon?: ReactNode;
  className?: string;
}

export function UserChip({ name, className }: UserChipProps) {
  return (
    <span className={cn('inline-flex items-center gap-2 px-2 py-1 bg-surface-sunken rounded-full text-sm', className)}>
      <Avatar name={name} size="sm" />
      {name}
    </span>
  );
}
