import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/shared/lib/cn';

const controlClass =
  'box-border w-full rounded-16 border-2 border-solid border-control bg-surface px-4 text-body text-ink outline-none focus:border-focus';

export interface AreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  ref?: Ref<HTMLTextAreaElement>;
}

export function AreaField({ label, className, ref, ...props }: AreaFieldProps) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-lab font-bold">
        {label}
      </label>
      <textarea
        ref={ref}
        id={id}
        rows={3}
        className={cn(controlClass, 'resize-y py-3.5')}
        {...props}
      />
    </div>
  );
}

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  children: ReactNode;
  ref?: Ref<HTMLSelectElement>;
}

export function SelectField({ label, className, children, ref, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-lab font-bold">
        {label}
      </label>
      <select ref={ref} id={id} className={cn(controlClass, 'min-h-14')} {...props}>
        {children}
      </select>
    </div>
  );
}

export interface CheckFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  ref?: Ref<HTMLInputElement>;
}

export function CheckField({ label, className, ref, ...props }: CheckFieldProps) {
  return (
    <label className={cn('flex min-h-12 items-center gap-3 font-bold', className)}>
      <input ref={ref} type="checkbox" className="h-6 w-6 accent-teal-deep" {...props} />
      {label}
    </label>
  );
}
