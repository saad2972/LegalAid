import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

export function useSkeletonDelay(delayMs = 150): boolean {
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowSkeleton(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  return showSkeleton;
}

export interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn('bg-slate-200 rounded animate-pulse-subtle', className)} aria-hidden="true" />;
}

export function SkeletonLine({ className }: SkeletonProps) {
  return <Skeleton className={cn('h-4 w-3/4', className)} />;
}

export function SkeletonAvatar({ className }: SkeletonProps) {
  return <Skeleton className={cn('w-10 h-10 rounded-full', className)} />;
}

export interface SkeletonListProps {
  rows?: number;
  label?: string;
  className?: string;
}

export function SkeletonList({ rows = 3, label = 'Loading…', className }: SkeletonListProps) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className={cn('space-y-3', className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3" aria-hidden="true">
          <SkeletonAvatar />
          <div className="flex-1 space-y-2">
            <SkeletonLine className="w-1/2" />
            <SkeletonLine className="w-1/3 h-3" />
          </div>
        </div>
      ))}
    </div>
  );
}
