import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { ChallengeList } from '../components/challenge-list';
import { RubricCard } from '../components/rubric-card';
import { RubricDisclosure } from '../components/rubric-disclosure';
import { SessionHistory } from '../components/session-history';
import { useProjectLabHome } from '../hooks/use-project-lab-home';

export function ProjectLabPage() {
  const { t } = useTranslation('projectLab');
  const state = useProjectLabHome();
  const shell = { kicker: t('kicker'), title: t('title'), lead: t('lead') };
  if (state.status === 'loading') {
    return (
      <AppPage {...shell}>
        <Skeleton className="h-64 w-full rounded-28" />
      </AppPage>
    );
  }
  if (state.status === 'error') {
    return (
      <AppPage {...shell}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('errors.title')}
          description={t('errors.body')}
          actionLabel={t('errors.retry')}
          onAction={state.retry}
        />
      </AppPage>
    );
  }
  return (
    <AppPage {...shell}>
      <RubricDisclosure />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="hidden md:block">
          <RubricCard />
        </div>
        <SessionHistory sessions={state.sessions} />
      </div>
      <ChallengeList challenges={state.challenges} />
    </AppPage>
  );
}
