import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';

export interface TaskShellProps {
  progressPercent: number | null;
  xp: number | null;
  exitLabel?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function TaskShell({ progressPercent, xp, exitLabel, footer, children }: TaskShellProps) {
  const { t } = useTranslation('task');
  const clamped =
    progressPercent === null ? null : Math.min(100, Math.max(0, Math.round(progressPercent)));
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="flex flex-none items-center gap-8 px-6 pt-5 lg:px-14">
        <Link to="/" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          <Icon name="close" size={20} />
          {exitLabel ?? t('shell.exit')}
        </Link>
        {clamped === null ? (
          <div className="flex-1" />
        ) : (
          <div
            role="progressbar"
            aria-label={t('shell.progress')}
            aria-valuenow={clamped}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-4 flex-1 rounded-8 bg-sunken"
          >
            <i
              className="block h-4 origin-left animate-fill rounded-8 bg-teal"
              style={{ width: `${clamped}%` }}
            />
          </div>
        )}
        {xp === null ? null : (
          <Chip tone="brasa" className="hidden font-mono sm:inline-flex">
            {t('shell.xp', { xp })}
          </Chip>
        )}
      </header>
      <main className="flex min-h-0 flex-1 flex-col items-center px-6 pt-7 pb-7">
        <div className="flex w-[1040px] max-w-full flex-col gap-[22px]">{children}</div>
      </main>
      {footer ? <div className="sticky bottom-0 z-10">{footer}</div> : null}
    </div>
  );
}
