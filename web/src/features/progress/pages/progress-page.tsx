import { Link } from '@tanstack/react-router';
import { SimuladoProgressCard } from '@/features/simulado';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { StatePanel } from '@/shared/ui/state-panel';
import { HistoryCard } from '../components/history-card';
import { OverviewCards } from '../components/overview-cards';
import { RankingPreviewCard } from '../components/ranking-preview-card';
import { ProgressSkeleton } from '../components/progress-skeleton';
import { StreakExtras } from '../components/streak-extras';
import { useProgressPage } from '../hooks/use-progress-page';

export function ProgressPage() {
  const { t } = useTranslation('progress');
  const page = useProgressPage();

  if (page.status === 'loading') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')}>
        <ProgressSkeleton />
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={page.retry}
        />
      </AppPage>
    );
  }
  if (page.status === 'empty') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')}>
        <StatePanel icon="trail" tone="teal" title={t('empty.title')} description={t('empty.body')}>
          <Link to="/" className={buttonVariants()}>
            {t('empty.cta')}
          </Link>
        </StatePanel>
      </AppPage>
    );
  }
  return (
    <AppPage kicker={t('kicker')} title={t('title')}>
      <div data-tour="progress-overview">
        <OverviewCards overview={page.overview} />
      </div>
      <div data-tour="progress-activity">
        <StreakExtras overview={page.overview} />
      </div>
      <SimuladoProgressCard />
      <div className="flex flex-none flex-wrap items-start gap-5">
        <HistoryCard days={page.days} timerMinutes={page.overview.timerMinutes} />
        {page.ranking ? (
          <div data-tour="progress-ranking" className="flex min-w-[280px] flex-1">
            <RankingPreviewCard ranking={page.ranking} />
          </div>
        ) : null}
      </div>
    </AppPage>
  );
}
