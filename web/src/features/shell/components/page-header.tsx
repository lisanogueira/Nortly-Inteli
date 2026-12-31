import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { useMethodologySeen } from '../hooks/use-methodology-seen';
import type { ShellSummary } from '../interfaces/summary.interface';

function MethodologyLink() {
  const { t } = useTranslation('shell');
  const seen = useMethodologySeen();
  return (
    <Link
      to="/metodologia"
      aria-label={t('header.methodology')}
      activeProps={{ 'aria-current': 'page' }}
      className={cn(
        'relative flex h-11 flex-none items-center gap-2 rounded-full px-3 text-chip font-bold whitespace-nowrap no-underline sm:px-4',
        seen ? 'bg-surface text-ink hover:bg-sunken' : 'bg-violet text-ink hover:brightness-95',
      )}
    >
      <Icon name="book" size={20} />
      <span className="hidden sm:inline">{t('header.methodology')}</span>
      {seen ? null : (
        <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-solid border-bg bg-brasa" />
      )}
    </Link>
  );
}

export interface PageHeaderProps {
  kicker: string;
  title: string;
  summary: ShellSummary | null;
}

export function PageHeader({ kicker, title, summary }: PageHeaderProps) {
  const { t } = useTranslation('shell');
  return (
    <div className="flex flex-none flex-wrap items-end justify-between gap-4">
      {title ? (
        <div className="flex min-w-[14rem] flex-1 flex-col">
          <span className="text-kick font-semibold text-muted">{kicker}</span>
          <h1 className="text-page font-extrabold tracking-[-0.02em] text-balance">{title}</h1>
        </div>
      ) : (
        <span />
      )}
      {summary ? (
        <div data-tour="stats" className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
          <MethodologyLink />
          <Link
            to="/perfil/notificacoes"
            aria-label={
              summary.unreadNotifications > 0
                ? t('header.notificationsUnread', { count: summary.unreadNotifications })
                : t('header.notifications')
            }
            className="relative flex size-11 items-center justify-center rounded-full bg-surface text-ink no-underline hover:bg-sunken"
          >
            <Icon name="bell" size={22} />
            {summary.unreadNotifications > 0 ? (
              <span className="absolute top-2 right-2 size-2.5 rounded-full border-2 border-solid border-surface bg-brasa" />
            ) : null}
          </Link>
          <Link to="/progresso" className="no-underline">
            <Chip tone="brasa" icon="flame">
              <span aria-hidden="true" className="sm:hidden">
                {t('header.streakShort', { count: summary.streak.current })}
              </span>
              <span className="sr-only sm:not-sr-only">
                {t('header.streak', { count: summary.streak.current })}
              </span>
              {summary.streak.atRisk ? (
                <span className="sr-only">{t('header.streakAtRisk')}</span>
              ) : null}
            </Chip>
          </Link>
          <Link to="/progresso" className="no-underline">
            <Chip tone="brasa" icon="bolt">
              {`${formatNumber(summary.xp.total)} XP`}
            </Chip>
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-2.5">
          <MethodologyLink />
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-8 w-36 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      )}
    </div>
  );
}
