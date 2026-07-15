import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: ReactNode;
}

export const buttonBase =
  'inline-flex items-center justify-center gap-2 font-medium rounded-lg ' +
  'transition-colors duration-fast ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white ' +
  'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none';
const base = buttonBase;

export const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-6 text-base',
};
const sizes = buttonSizes;

export const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-brand-primary text-content-inverse hover:bg-brand-primary-hover active:bg-brand-primary-active',
  secondary: 'bg-surface-raised text-content-primary border border-border-strong hover:bg-surface-hover',
  outline: 'bg-transparent text-brand-primary border border-brand-primary hover:bg-brand-primary-subtle',
  ghost: 'bg-transparent text-content-body hover:bg-surface-hover',
  danger: 'bg-danger-solid text-content-inverse hover:bg-rose-700 active:bg-rose-800',
  link: 'bg-transparent text-content-link hover:text-content-link-hover hover:underline underline-offset-2 h-auto px-0',
};
const variants = buttonVariants;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(base, sizes[size], variants[variant], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={loading && typeof children === 'string' ? children : undefined}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : children}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  'aria-label': string;
  children: ReactNode;
}

const iconSizes: Record<'sm' | 'md', string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant = 'ghost', size = 'md', className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(base, iconSizes[size], variants[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
});
