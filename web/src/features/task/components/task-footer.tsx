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
        'flex flex-none items-center justify-between gap-6 px-6 py-4 lg:px-14',
        toneClass[tone],
      )}
    >
      {typeof hint === 'string' ? <span className="text-sm text-muted">{hint}</span> : hint}
      {children}
    </footer>
  );
}
