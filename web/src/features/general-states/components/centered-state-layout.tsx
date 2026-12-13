import type { ReactNode } from 'react';
import { Logo } from '@/shared/ui/logo';

export interface CenteredStateLayoutProps {
  children: ReactNode;
}

export function CenteredStateLayout({ children }: CenteredStateLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-bg px-6 py-12">
      <Logo />
      <div className="w-full max-w-[560px]">{children}</div>
    </main>
  );
}
