import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

export interface TaskFooterProps {
  hint: ReactNode;
  tone?: 'default' | 'correct' | 'wrong';
  children: ReactNode;
}

const toneClass = {
  default: 'bg-surface',
  correct: 'bg-teal-tint',
  wrong: 'bg-erro-tint',
} as const;

export function TaskFooter({ hint, tone = 'default', children }: TaskFooterProps) {
  return (
    <footer
      className={cn(
        'flex flex-none flex-col items-stretch gap-3 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-between md:gap-6 md:px-6 md:py-4 lg:px-14',
        toneClass[tone],
      )}
    >
      {typeof hint === 'string' ? (
        <span className="hidden text-sm text-muted md:block">{hint}</span>
      ) : (
        hint
      )}
      {children}
    </footer>
  );
}
