import { Sparkles, AlertCircle, CloudOff } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { AiStatus } from '@/lib/case-status';

export interface AIStatusIndicatorProps {
  status: AiStatus;
  confidence?: number;
  className?: string;
}

export function AIStatusIndicator({ status, confidence, className }: AIStatusIndicatorProps) {
  if (status === 'triaged') {
    return (
      <span
        className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-ai-bg text-ai-fg', className)}
      >
        <Sparkles className="w-3 h-3" aria-hidden="true" />
        AI-triaged{confidence !== undefined ? ` · ${confidence}% confident` : ''}
      </span>
    );
  }

  if (status === 'needs_review') {
    return (
      <span
        className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-warning-bg text-warning-fg', className)}
      >
        <AlertCircle className="w-3 h-3" aria-hidden="true" />
        Needs supervisor review
      </span>
    );
  }

  return (
    <span
      className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700', className)}
    >
      <CloudOff className="w-3 h-3" aria-hidden="true" />
      AI unavailable — manual triage
    </span>
  );
}

export function AIFallbackPill({ className }: { className?: string }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-bg text-warning-fg text-xs font-medium', className)}
    >
      <CloudOff className="w-3 h-3" aria-hidden="true" />
      AI features degraded on this case
    </span>
  );
}
