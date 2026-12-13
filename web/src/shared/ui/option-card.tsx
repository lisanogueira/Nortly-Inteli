import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Icon } from './icon';

export type OptionCardState = 'idle' | 'selected' | 'correct' | 'wrong';

const stateClass: Record<OptionCardState, string> = {
  idle: 'border-surface bg-surface hover:border-line',
  selected: 'border-ink bg-surface',
  correct: 'border-teal-deep bg-teal-tint',
  wrong: 'border-erro-deep bg-erro-tint',
};

export interface OptionCardProps {
  children: ReactNode;
  description?: string;
  marker?: string;
  state?: OptionCardState;
  disabled?: boolean;
  role?: 'radio' | 'checkbox';
  onSelect: () => void;
  className?: string;
}

export function OptionCard({
  children,
  description,
  marker,
  state = 'idle',
  disabled = false,
  role = 'radio',
  onSelect,
  className,
}: OptionCardProps) {
  const checked = state !== 'idle';
  return (
    <button
      type="button"
      role={role}
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'box-border flex min-h-[74px] flex-none cursor-pointer items-center gap-4 rounded-22 border-2 border-solid px-[22px] py-3 text-left text-[19px] leading-[26px] font-semibold text-ink transition-colors disabled:cursor-default',
        stateClass[state],
        className,
      )}
    >
      {marker ? (
        <span
          className={cn(
            'flex size-11 flex-none items-center justify-center rounded-14 font-display text-[18px] font-extrabold',
            state === 'selected' ? 'bg-ink text-surface' : 'bg-sunken text-ink',
            state === 'correct' && 'bg-teal-deep text-surface',
            state === 'wrong' && 'bg-erro-deep text-surface',
          )}
        >
          {marker}
        </span>
      ) : null}
      <span className="flex flex-1 flex-col gap-0.5">
        <span>{children}</span>
        {description ? <span className="text-sm font-normal text-muted">{description}</span> : null}
      </span>
      {state === 'correct' ? <Icon name="check" className="text-teal-deep" /> : null}
      {state === 'wrong' ? <Icon name="close" className="text-erro-deep" /> : null}
    </button>
  );
}
