import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export interface PillProps {
  selected: boolean;
  children: ReactNode;
  onClick: () => void;
}

export function Pill({ selected, children, onClick }: PillProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'box-border inline-flex min-h-11 cursor-pointer items-center rounded-full border-0 px-[18px] text-btn-sm font-bold',
        selected ? 'bg-ink text-surface' : 'bg-surface text-ink-2 hover:bg-sunken',
      )}
    >
      {children}
    </button>
  );
}
