import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  label: ReactNode;
  id?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, id, className, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <label htmlFor={fieldId} className="flex items-center gap-2 cursor-pointer">
      <input
        ref={ref}
        id={fieldId}
        type="checkbox"
        className={cn(
          'h-4 w-4 rounded border-border-strong text-brand-primary ' +
            'focus:ring-2 focus:ring-brand-primary focus:ring-offset-0 ' +
            'cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
      <span className="text-sm text-content-body">{label}</span>
    </label>
  );
});

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  label: ReactNode;
  id?: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, id, className, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <label htmlFor={fieldId} className="flex items-center gap-2 cursor-pointer">
      <input
        ref={ref}
        id={fieldId}
        type="radio"
        className={cn(
          'h-4 w-4 rounded-full border-border-strong text-brand-primary ' +
            'focus:ring-2 focus:ring-brand-primary focus:ring-offset-0 ' +
            'cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
      <span className="text-sm text-content-body">{label}</span>
    </label>
  );
});
