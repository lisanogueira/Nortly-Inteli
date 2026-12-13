import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import type { ShellSummary } from '../interfaces/summary.interface';

export interface PageHeaderProps {
  kicker: string;
  title: string;
  summary: ShellSummary | null;
}

export function PageHeader({ kicker, title, summary }: PageHeaderProps) {
  const { t } = useTranslation('shell');
  return (
    <div className="flex flex-none items-end justify-between gap-4">
      {title ? (
        <div className="flex min-w-0 flex-col">
          <span className="text-kick font-semibold text-muted">{kicker}</span>
          <h1 className="text-page font-extrabold tracking-[-0.02em]">{title}</h1>
        </div>
      ) : (
        <span />
      )}
      {summary ? (
        <div data-tour="stats" className="flex items-center gap-2.5">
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
              <span>{t('header.streak', { count: summary.streak.current })}</span>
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
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-8 w-36 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      )}
    </div>
  );
}
