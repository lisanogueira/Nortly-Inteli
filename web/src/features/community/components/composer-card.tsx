import type { UseFormRegisterReturn } from 'react-hook-form';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { cardVariants } from '@/shared/ui/card-variants';
import { maxPostLength } from '../schemas/community-forms.schema';
import { TextAreaField } from './text-area-field';

export interface ComposerCardProps {
  label: string;
  placeholder: string;
  hint: string;
  submitLabel: string;
  rows: number;
  field: UseFormRegisterReturn<'text'>;
  error: string | undefined;
  submitting: boolean;
  onSubmit: () => void;
}

export function ComposerCard({
  label,
  placeholder,
  hint,
  submitLabel,
  rows,
  field,
  error,
  submitting,
  onSubmit,
}: ComposerCardProps) {
  return (
    <form
      noValidate
      aria-label={label}
      className={cn(cardVariants(), 'gap-3')}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <TextAreaField
        label={label}
        rows={rows}
        maxLength={maxPostLength}
        placeholder={placeholder}
        error={error}
        {...field}
      />
      <div className="flex items-center justify-between gap-4">
        <span className="hidden text-sm text-muted md:block">{hint}</span>
        <Button type="submit" size="sm" className="ml-auto" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
