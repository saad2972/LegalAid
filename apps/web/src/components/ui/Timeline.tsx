import { cn } from '@/lib/cn';
import { StatusBadge } from './Badge';
import type { CaseStatus } from '@/lib/case-status';

export interface TimelineEntry {
  id: string;
  status: CaseStatus;
  actorName: string;
  timestamp: string;
  description: string;
}

export interface TimelineProps {
  entries: TimelineEntry[];
  className?: string;
}

export function Timeline({ entries, className }: TimelineProps) {
  return (
    <ol className={cn('relative space-y-4 pl-8 border-l border-border', className)}>
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[33px] top-1 w-4 h-4 rounded-full bg-brand-primary ring-4 ring-surface-page"
          />
          <div className="flex flex-col gap-1 animate-fade-in">
            <div className="flex items-center gap-2">
              <StatusBadge status={entry.status} size="sm" />
              <span className="text-xs text-content-secondary">
                {entry.actorName} · {entry.timestamp}
              </span>
            </div>
            <p className="text-sm text-content-body">{entry.description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
