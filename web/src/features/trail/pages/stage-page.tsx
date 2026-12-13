import { Link, Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { StatePanel } from '@/shared/ui/state-panel';
import { StageHero } from '../components/stage-hero';
import { StageRecommendationCard } from '../components/stage-recommendation-card';
import { StageResourcesCard } from '../components/stage-resources-card';
import { StageSkeleton } from '../components/stage-skeleton';
import { StageTasksCard } from '../components/stage-tasks-card';
import { useStagePage } from '../hooks/use-stage-page';

export interface StagePageProps {
  stageId: string;
}

function BackToTrail() {
  const { t } = useTranslation('trail');
  return (
    <Link to="/" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('stageDetails.backToTrail')}
    </Link>
  );
}

export function StagePage({ stageId }: StagePageProps) {
  const { t } = useTranslation('trail');
  const page = useStagePage(stageId);
  const fallbackKicker = t('stageDetails.kickerFallback');

  if (page.status === 'loading') {
    return (
      <AppPage kicker={fallbackKicker} title={t('stageDetails.title')} back={<BackToTrail />}>
        <StageSkeleton />
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage kicker={fallbackKicker} title={t('stageDetails.title')} back={<BackToTrail />}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('stageDetails.error.title')}
          description={t('stageDetails.error.body')}
          actionLabel={t('stageDetails.error.retry')}
          onAction={page.retry}
        />
      </AppPage>
    );
  }
  if (page.status === 'notFound') return <Navigate to="/" replace />;
  const { stage, actions } = page;
  return (
    <AppPage kicker={stage.careerName} title={t('stageDetails.title')} back={<BackToTrail />}>
      <StageHero stage={stage} />
      <div className="flex flex-none flex-col items-start gap-6 xl:flex-row">
        <StageTasksCard tasks={stage.tasks} />
        <div className="flex min-w-0 flex-1 flex-col gap-5 self-stretch">
          <StageResourcesCard stage={stage} tab={actions.tab} onTabChange={actions.selectTab} />
          {stage.recommendation ? (
            <StageRecommendationCard
              recommendation={stage.recommendation}
              helpedPending={actions.helpedPending}
              reportPending={actions.reportPending}
              onToggleHelped={actions.toggleHelped}
              onReport={actions.sendReport}
            />
          ) : null}
        </div>
      </div>
    </AppPage>
  );
}
