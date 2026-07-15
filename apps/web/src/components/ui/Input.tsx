import { forwardRef, useId, useState } from 'react';
import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/cn';

const controlBase =
  'w-full px-4 py-2.5 text-base rounded-md ' +
  'bg-surface-raised text-content-primary placeholder:text-content-disabled ' +
  'border border-border-strong ' +
  'hover:border-slate-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-0 focus:border-brand-primary ' +
  'disabled:bg-surface-sunken disabled:cursor-not-allowed ' +
  'aria-[invalid=true]:border-danger-solid aria-[invalid=true]:focus:ring-danger-solid';

interface FieldChromeProps {
  label?: string;
  helperText?: string;
  error?: string;
  id: string;
  describedBy?: string;
}

function FieldLabel({ label, id }: { label?: string; id: string }) {
  if (!label) return null;
  return (
    <label htmlFor={id} className="block text-sm font-medium text-content-primary mb-1">
      {label}
    </label>
  );
}

function FieldHelper({ helperText, error, describedBy }: Omit<FieldChromeProps, 'id' | 'label'>) {
  if (error) {
    return (
      <p id={describedBy} className="text-xs text-danger-fg mt-1 flex items-center gap-1" aria-live="polite">
        {error}
      </p>
    );
  }
  if (helperText) {
    return (
      <p id={describedBy} className="text-xs text-content-secondary mt-1">
        {helperText}
      </p>
    );
  }
  return null;
}

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label?: string;
  helperText?: string;
  error?: string;
  id?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, id, type = 'text', className, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const describedBy = error || helperText ? `${fieldId}-description` : undefined;
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="space-y-1">
      <FieldLabel label={label} id={fieldId} />
      <div className="relative">
        <input
          ref={ref}
          id={fieldId}
          type={isPassword && revealed ? 'text' : type}
          className={cn(controlBase, isPassword && 'pr-11', className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-content-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            {revealed ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
          </button>
        )}
      </div>
      <FieldHelper helperText={helperText} error={error} describedBy={describedBy} />
    </div>
  );
});

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label?: string;
  helperText?: string;
  error?: string;
  id?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, helperText, error, id, className, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const describedBy = error || helperText ? `${fieldId}-description` : undefined;

  return (
    <div className="space-y-1">
      <FieldLabel label={label} id={fieldId} />
      <textarea
        ref={ref}
        id={fieldId}
        className={cn(controlBase, 'min-h-[120px] leading-normal', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      <FieldHelper helperText={helperText} error={error} describedBy={describedBy} />
    </div>
  );
});
