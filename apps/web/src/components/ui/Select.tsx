import { forwardRef, useId } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label?: string;
  helperText?: string;
  error?: string;
  id?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, helperText, error, id, options, placeholder, className, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const describedBy = error || helperText ? `${fieldId}-description` : undefined;

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-content-primary mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={fieldId}
          className={cn(
            'w-full px-4 py-2.5 pr-10 text-base rounded-md appearance-none ' +
              'bg-surface-raised text-content-primary ' +
              'border border-border-strong ' +
              'hover:border-slate-400 ' +
              'focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-0 focus:border-brand-primary ' +
              'disabled:bg-surface-sunken disabled:cursor-not-allowed ' +
              'aria-[invalid=true]:border-danger-solid aria-[invalid=true]:focus:ring-danger-solid',
            className,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        >
          {placeholder && (
            <option value="" disabled hidden>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="w-4 h-4 text-content-secondary absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
      {error ? (
        <p id={describedBy} className="text-xs text-danger-fg mt-1" aria-live="polite">
          {error}
        </p>
      ) : helperText ? (
        <p id={describedBy} className="text-xs text-content-secondary mt-1">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
