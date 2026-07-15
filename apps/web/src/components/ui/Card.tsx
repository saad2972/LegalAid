import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  compact?: boolean;
  flat?: boolean;
  emphasized?: boolean;
}

export function Card({ interactive, compact, flat, emphasized, className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'bg-surface-raised border border-border rounded-xl shadow-sm',
        compact ? 'p-4' : 'p-6',
        interactive && 'hover:shadow-md hover:border-border-strong cursor-pointer transition-all duration-fast',
        flat && 'shadow-none',
        emphasized && 'bg-brand-primary-subtle border-brand-primary-muted',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-start justify-between mb-4', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-lg font-semibold text-content-primary', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-sm text-content-secondary mt-1', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-center justify-end gap-2 mt-6 pt-4 border-t border-border', className)} {...props}>
      {children}
    </div>
  );
}
