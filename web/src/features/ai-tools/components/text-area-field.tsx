import { useId, type TextareaHTMLAttributes } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';

export interface TextAreaFieldProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  keyof UseFormRegisterReturn
> {
  label: string;
  field: UseFormRegisterReturn;
  error: string | undefined;
}

export function TextAreaField({ label, field, error, className, ...props }: TextAreaFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-lab font-bold">
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? messageId : undefined}
        className={cn(
          'box-border min-h-40 resize-y rounded-16 border-2 border-solid bg-surface px-4 py-3 text-body text-ink outline-none placeholder:text-muted focus:border-focus',
          error ? 'border-erro-deep' : 'border-control',
        )}
        {...field}
        {...props}
      />
      {error ? (
        <span id={messageId} className="flex items-center gap-1.5 text-sm text-erro-deep">
          <Icon name="info" size={16} />
          {error}
        </span>
      ) : null}
    </div>
  );
}
