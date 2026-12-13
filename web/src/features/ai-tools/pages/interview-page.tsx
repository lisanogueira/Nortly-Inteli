import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { BackToTools } from '../components/back-to-tools';
import { UsageLimitPanel } from '../components/usage-limit-panel';
import { useInterviewPage } from '../hooks/use-interview-page';
import { InterviewStage } from './interview-stage';

export function InterviewPage() {
  const { t } = useTranslation('aiTools');
  const page = useInterviewPage();
  const kicker = t('interview.kicker');
  const title = t('interview.title');

  if (page.status === 'loading') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <Skeleton className="h-[536px] max-w-[860px] rounded-28" />
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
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
  if (page.status === 'limit') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <UsageLimitPanel paidTitle={t('limit.interviewTitle')} tier={page.tier} />
      </AppPage>
    );
  }
  return (
    <AppPage kicker={kicker} title={title} back={<BackToTools />}>
      <InterviewStage view={page.view} usage={page.usage} tier={page.tier} />
    </AppPage>
  );
}
