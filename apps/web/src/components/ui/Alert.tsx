import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './Button';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

const variantConfig: Record<AlertVariant, { icon: typeof Info; wrapper: string; title: string; role: 'alert' | 'status' }> = {
  info: { icon: Info, wrapper: 'bg-info-bg border-info-solid/30', title: 'text-info-fg', role: 'status' },
  success: { icon: CheckCircle2, wrapper: 'bg-success-bg border-success-solid/30', title: 'text-success-fg', role: 'status' },
  warning: { icon: AlertTriangle, wrapper: 'bg-warning-bg border-warning-solid/30', title: 'text-warning-fg', role: 'alert' },
  danger: { icon: AlertCircle, wrapper: 'bg-danger-bg border-danger-solid/30', title: 'text-danger-fg', role: 'alert' },
};

export interface AlertProps {
  variant?: AlertVariant;
  title: string;
  description?: ReactNode;
  referenceId?: string;
  onRetry?: () => void;
  className?: string;
}

export function Alert({ variant = 'info', title, description, referenceId, onRetry, className }: AlertProps) {
  const config = variantConfig[variant];
  const Icon = config.icon;

  return (
    <div role={config.role} className={cn('flex items-start gap-3 p-4 rounded-lg border', config.wrapper, className)}>
      <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', config.title)} aria-hidden="true" />
      <div className="flex-1">
        <p className={cn('text-sm font-medium', config.title)}>{title}</p>
        {description && <p className="text-sm text-content-body mt-1">{description}</p>}
        {referenceId && <p className="text-xs font-mono text-content-secondary mt-2">Ref: {referenceId}</p>}
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="mt-3">
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}
