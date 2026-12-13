import type { ReactNode } from 'react';

export interface TaskFooterProps {
  hint: string;
  children: ReactNode;
}

export function TaskFooter({ hint, children }: TaskFooterProps) {
  return (
    <footer className="flex flex-none items-center justify-between gap-6 bg-surface px-6 py-5 lg:px-14">
      <span className="text-sm text-muted">{hint}</span>
      {children}
    </footer>
  );
}
