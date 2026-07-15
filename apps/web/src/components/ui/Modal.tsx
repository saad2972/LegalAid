import { Children, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg' | 'xl';
  /** Destructive-confirm modals require an explicit Cancel — ESC must not dismiss (IA §1.5). */
  disableEscapeAndOverlayClose?: boolean;
}

const sizeClasses = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  disableEscapeAndOverlayClose = false,
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            'fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-overlay',
            'data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out',
          )}
        />
        <Dialog.Content
          onEscapeKeyDown={(event) => {
            if (disableEscapeAndOverlayClose) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (disableEscapeAndOverlayClose) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (disableEscapeAndOverlayClose) event.preventDefault();
          }}
          className={cn(
            'fixed left-1/2 top-1/2 z-modal -translate-x-1/2 -translate-y-1/2',
            'w-full bg-surface-raised rounded-xl shadow-lg p-6',
            'max-h-[90vh] overflow-y-auto',
            'md:data-[state=open]:animate-scale-in-centered',
            'max-md:bottom-0 max-md:left-0 max-md:right-0 max-md:top-auto',
            'max-md:translate-x-0 max-md:translate-y-0 max-md:max-w-none',
            'max-md:rounded-b-none max-md:rounded-t-2xl',
            'max-md:data-[state=open]:animate-slide-in-up',
            sizeClasses[size],
          )}
        >
          <div className="flex items-start justify-between mb-4">
            <div>
              <Dialog.Title className="text-xl font-semibold text-content-primary">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="text-sm text-content-secondary mt-1">{description}</Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <IconButton variant="ghost" size="sm" aria-label="Close">
                <X className="w-4 h-4" aria-hidden="true" />
              </IconButton>
            </Dialog.Close>
          </div>
          {children}
          {footer && (
            <div
              className={cn(
                'flex items-center gap-2 mt-6',
                Children.count(footer) === 1 ? 'justify-center' : 'justify-end',
              )}
            >
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
