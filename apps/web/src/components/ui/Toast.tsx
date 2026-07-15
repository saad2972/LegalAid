import { Toaster as SonnerToaster, toast as sonnerToast } from 'sonner';
import { CheckCircle2, Info, AlertTriangle, AlertCircle } from 'lucide-react';

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex items-start gap-3 p-4 min-w-[320px] max-w-[380px] ' +
            'bg-surface-raised border border-border rounded-lg shadow-md ' +
            'data-[type=info]:border-l-4 data-[type=info]:border-l-info-solid ' +
            'data-[type=success]:border-l-4 data-[type=success]:border-l-success-solid ' +
            'data-[type=warning]:border-l-4 data-[type=warning]:border-l-warning-solid ' +
            'data-[type=error]:border-l-4 data-[type=error]:border-l-danger-solid',
          title: 'text-sm font-medium text-content-primary',
          description: 'text-xs text-content-secondary mt-0.5',
          actionButton: 'bg-brand-primary text-content-inverse text-xs font-medium px-2.5 py-1.5 rounded-md',
          closeButton: 'text-content-secondary',
        },
      }}
    />
  );
}

export interface ToastOptions {
  description?: string;
  action?: { label: string; onClick: () => void };
}

// info/success auto-dismiss ~5s; warning/error ~8s (§6.11). Toasts with an action don't auto-dismiss.
export const toast = {
  info: (title: string, options?: ToastOptions) =>
    sonnerToast.info(title, {
      description: options?.description,
      action: options?.action,
      duration: options?.action ? Infinity : 5000,
      icon: <Info className="w-4 h-4 text-info-solid" aria-hidden="true" />,
    }),
  success: (title: string, options?: ToastOptions) =>
    sonnerToast.success(title, {
      description: options?.description,
      action: options?.action,
      duration: options?.action ? Infinity : 5000,
      icon: <CheckCircle2 className="w-4 h-4 text-success-solid" aria-hidden="true" />,
    }),
  warning: (title: string, options?: ToastOptions) =>
    sonnerToast.warning(title, {
      description: options?.description,
      action: options?.action,
      duration: options?.action ? Infinity : 8000,
      icon: <AlertTriangle className="w-4 h-4 text-warning-solid" aria-hidden="true" />,
    }),
  error: (title: string, options?: ToastOptions) =>
    sonnerToast.error(title, {
      description: options?.description,
      action: options?.action,
      duration: options?.action ? Infinity : 8000,
      icon: <AlertCircle className="w-4 h-4 text-danger-solid" aria-hidden="true" />,
    }),
};
