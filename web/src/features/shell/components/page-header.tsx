import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { useMethodologySeen } from '../hooks/use-methodology-seen';
import type { ShellSummary } from '../interfaces/summary.interface';

function MethodologyLink({ onPhone }: { onPhone: boolean }) {
  const { t } = useTranslation('shell');
  const seen = useMethodologySeen();
  return (
    <Link
      to="/metodologia"
      aria-label={t('header.methodology')}
      activeProps={{ 'aria-current': 'page' }}
      className={cn(
        'relative h-10 flex-none items-center gap-2 rounded-full px-2.5 text-chip font-bold whitespace-nowrap no-underline md:h-11 md:px-4',
        onPhone ? 'flex' : 'hidden md:flex',
        seen ? 'bg-surface text-ink hover:bg-sunken' : 'bg-violet text-ink hover:brightness-95',
      )}
    >
      <Icon name="book" size={20} />
      <span className="hidden md:inline">{t('header.methodology')}</span>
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
  fullStatsOnPhone?: boolean;
}

export function PageHeader({ kicker, title, summary, fullStatsOnPhone = false }: PageHeaderProps) {
  const { t } = useTranslation('shell');
  return (
    <div className="flex flex-none items-center justify-between gap-3 md:flex-wrap md:items-end md:gap-4">
      {title ? (
        <div className="flex min-w-0 flex-1 flex-col md:min-w-[14rem]">
          <span className="hidden text-kick font-semibold text-muted md:block">{kicker}</span>
          <h1
            className={cn(
              'font-extrabold tracking-[-0.02em] md:text-page',
              fullStatsOnPhone ? 'text-t3 whitespace-nowrap' : 'text-[26px] leading-8 text-balance',
            )}
          >
            {title}
          </h1>
        </div>
      ) : (
        <span />
      )}
      {summary ? (
        <div
          data-tour="stats"
          className="flex flex-none items-center gap-1 md:flex-wrap md:gap-2.5"
        >
          <MethodologyLink onPhone={fullStatsOnPhone} />
          <Link
            to="/perfil/notificacoes"
            aria-label={
              summary.unreadNotifications > 0
                ? t('header.notificationsUnread', { count: summary.unreadNotifications })
                : t('header.notifications')
            }
            className="relative flex size-10 items-center justify-center rounded-full bg-surface text-ink no-underline hover:bg-sunken md:size-11"
          >
            <Icon name="bell" size={22} />
            {summary.unreadNotifications > 0 ? (
              <span className="absolute top-2 right-2 size-2.5 rounded-full border-2 border-solid border-surface bg-brasa" />
            ) : null}
          </Link>
          <Link to="/progresso" className="no-underline">
            <Chip tone="brasa" icon="flame" className="max-md:px-2">
              <span aria-hidden="true" className="md:hidden">
                {formatNumber(summary.streak.current)}
              </span>
              <span className="sr-only md:not-sr-only">
                {t('header.streak', { count: summary.streak.current })}
              </span>
              {summary.streak.atRisk ? (
                <span className="sr-only">{t('header.streakAtRisk')}</span>
              ) : null}
            </Chip>
          </Link>
          <Link
            to="/progresso"
            className={cn('no-underline md:block', fullStatsOnPhone ? '' : 'hidden')}
          >
            <Chip tone="brasa" icon="bolt" className="max-md:px-2">
              {formatNumber(summary.xp.total)}
              <span className="max-md:sr-only">{t('header.xpUnit')}</span>
            </Chip>
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-2.5">
          <MethodologyLink onPhone={fullStatsOnPhone} />
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-8 w-16 rounded-full md:w-36" />
          <Skeleton className="hidden h-8 w-24 rounded-full md:block" />
        </div>
      )}
    </div>
  );
}
