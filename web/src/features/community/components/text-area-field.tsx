import { useId, type Ref, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';

export interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string | undefined;
  ref?: Ref<HTMLTextAreaElement>;
}

export function TextAreaField({ label, error, className, ref, ...props }: TextAreaFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <label htmlFor={id} className="text-lab font-bold">
        {label}
      </label>
      <textarea
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? messageId : undefined}
        className={cn(
          'box-border w-full resize-none rounded-16 border-2 border-solid bg-surface px-4 py-3.5 text-body text-ink outline-none placeholder:text-muted focus:border-focus',
          error ? 'border-erro-deep' : 'border-control',
        )}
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
