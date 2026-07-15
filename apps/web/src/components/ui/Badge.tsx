import type { ReactNode } from 'react';
import { Inbox, Compass, UserCheck, Loader, Clock, CheckCircle2, Archive, Minus, AlertCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { CaseStatus, Urgency } from '@/lib/case-status';

const badgeBase = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap';

interface StatusConfig {
  label: string;
  icon: ReactNode;
  className: string;
}

// Sentence-case labels — deviation from IA §7.3 UPPERCASE vocab, per UI spec §7.1 OQ-16/17.
const STATUS_CONFIG: Record<CaseStatus, StatusConfig> = {
  NEW: { label: 'New', icon: <Inbox className="w-3 h-3" aria-hidden="true" />, className: 'bg-status-new-bg text-status-new-fg' },
  TRIAGED: { label: 'Triaged', icon: <Compass className="w-3 h-3" aria-hidden="true" />, className: 'bg-status-triaged-bg text-status-triaged-fg' },
  ASSIGNED: { label: 'Assigned', icon: <UserCheck className="w-3 h-3" aria-hidden="true" />, className: 'bg-status-assigned-bg text-status-assigned-fg' },
  IN_PROGRESS: { label: 'In progress', icon: <Loader className="w-3 h-3" aria-hidden="true" />, className: 'bg-status-in-progress-bg text-status-in-progress-fg' },
  AWAITING_CITIZEN: { label: 'Awaiting response', icon: <Clock className="w-3 h-3" aria-hidden="true" />, className: 'bg-status-awaiting-citizen-bg text-status-awaiting-citizen-fg' },
  RESOLVED: { label: 'Resolved', icon: <CheckCircle2 className="w-3 h-3" aria-hidden="true" />, className: 'bg-status-resolved-bg text-status-resolved-fg' },
  CLOSED: { label: 'Closed', icon: <Archive className="w-3 h-3" aria-hidden="true" />, className: 'bg-status-closed-bg text-status-closed-fg' },
};

export interface StatusBadgeProps {
  status: CaseStatus;
  size?: 'sm' | 'md';
  className?: string;
}

export function StatusBadge({ status, size = 'md', className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span className={cn(badgeBase, size === 'sm' && 'px-2 py-0.5', config.className, className)} aria-label={config.label}>
      {config.icon}
      {config.label}
    </span>
  );
}

interface UrgencyConfig {
  label: string;
  icon: ReactNode;
  className: string;
}

const URGENCY_CONFIG: Record<Urgency, UrgencyConfig> = {
  low: { label: 'Low', icon: <Minus className="w-3 h-3" aria-hidden="true" />, className: 'bg-slate-100 text-slate-700' },
  medium: { label: 'Medium', icon: <AlertCircle className="w-3 h-3" aria-hidden="true" />, className: 'bg-amber-100 text-amber-700' },
  high: { label: 'High priority', icon: <AlertTriangle className="w-3 h-3" aria-hidden="true" />, className: 'bg-rose-100 text-rose-700 ring-1 ring-rose-300' },
};

export interface UrgencyBadgeProps {
  urgency: Urgency | null | undefined;
  size?: 'sm' | 'md';
  className?: string;
}

export function UrgencyBadge({ urgency, size = 'md', className }: UrgencyBadgeProps) {
  if (!urgency) return null;
  const config = URGENCY_CONFIG[urgency];
  return (
    <span className={cn(badgeBase, size === 'sm' && 'px-2 py-0.5', config.className, className)} aria-label={config.label}>
      {config.icon}
      {config.label}
    </span>
  );
}
