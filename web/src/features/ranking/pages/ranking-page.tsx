import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { StatePanel } from '@/shared/ui/state-panel';
import { PositionDialog } from '../components/position-dialog';
import { RankingActions } from '../components/ranking-actions';
import { RankingList } from '../components/ranking-list';
import { RankingPodium } from '../components/ranking-podium';
import { RankingSkeleton } from '../components/ranking-skeleton';
import { RankingToolbar } from '../components/ranking-toolbar';
import { useRankingPage } from '../hooks/use-ranking-page';

function BackToProgress() {
  const { t } = useTranslation('ranking');
  return (
    <Link to="/progresso" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('backToProgress')}
    </Link>
  );
}

export function RankingPage() {
  const { t } = useTranslation('ranking');
  const page = useRankingPage();

  if (page.status === 'loading') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')} back={<BackToProgress />}>
        <RankingSkeleton />
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')} back={<BackToProgress />}>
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
      <AppPage kicker={t('kicker')} title={t('title')} back={<BackToProgress />}>
        <StatePanel icon="trophy" title={t('empty.title')} description={t('empty.body')} />
      </AppPage>
    );
  }
  const { view } = page;
  return (
    <AppPage kicker={t('kicker')} title={t('title')} back={<BackToProgress />}>
      <RankingToolbar week={view.week} onChangeWeek={view.changeWeek} />
      <RankingPodium entries={view.podium} />
      <RankingList rows={view.rest} pinnedMe={view.pinnedMe} onOpenDetail={view.openDetail} />
      <RankingActions
        expanded={view.expanded}
        expandable={view.expandable}
        topSize={view.topSize}
        onToggleExpanded={view.toggleExpanded}
      />
      <span className="flex items-center gap-2.5 text-sm text-muted">
        <Icon name="shield" size={18} />
        {t('privacy')}
      </span>
      <PositionDialog open={view.detailOpen} ranking={view.ranking} onClose={view.closeDetail} />
    </AppPage>
  );
}
