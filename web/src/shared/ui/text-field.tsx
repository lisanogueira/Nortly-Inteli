import { useId, type InputHTMLAttributes, type Ref } from 'react';
import { cn } from '@/shared/lib/cn';
import { Icon } from './icon';

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | undefined;
  hint?: string;
  ref?: Ref<HTMLInputElement>;
}

export function TextField({ label, error, hint, className, id, ref, ...props }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="text-lab font-bold">
        {label}
      </label>
      <div
        className={cn(
          'box-border flex min-h-14 flex-none items-center gap-2.5 rounded-16 border-2 border-solid bg-surface px-4 text-body text-ink focus-within:border-focus',
          error ? 'border-erro-deep' : 'border-control',
        )}
      >
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className="min-w-0 flex-1 border-0 bg-transparent p-0 text-ink outline-none placeholder:text-muted"
          {...props}
        />
      </div>
      {message ? (
        <span
          id={messageId}
          className={cn(
            'flex items-center gap-1.5 text-sm',
            error ? 'text-erro-deep' : 'text-muted',
          )}
        >
          {error ? <Icon name="info" size={16} /> : null}
          {message}
        </span>
      ) : null}
    </div>
  );
}
