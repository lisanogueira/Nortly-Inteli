import { cn } from '@/shared/lib/cn';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  label: string;
  onChange: (value: T) => void;
  className?: string;
}

export function Segmented<T extends string>({
  options,
  value,
  label,
  onChange,
  className,
}: SegmentedProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'inline-flex max-w-full flex-none gap-1 self-start rounded-22 bg-surface p-1',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              onChange(option.value);
            }}
            className={cn(
              'flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-18 border-0 px-3.5 text-center text-btn-sm font-bold sm:px-[22px]',
              active ? 'bg-ink text-surface' : 'bg-transparent text-ink-2',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
