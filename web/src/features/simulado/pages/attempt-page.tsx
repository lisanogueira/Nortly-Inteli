import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { ReportSummary } from '../components/report-summary';
import { ReviewList } from '../components/review-list';
import { useAttemptPage } from '../hooks/use-attempt-page';
import { BlockRunner } from './block-runner';

function BackLink() {
  const { t } = useTranslation('simulado');
  return (
    <Link to="/simulado" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('back')}
    </Link>
  );
}

export function AttemptPage({ attemptId }: { attemptId: string }) {
  const { t } = useTranslation('simulado');
  const state = useAttemptPage(attemptId);
  const kicker = t('kicker');
  if (state.status === 'loading') {
    return (
      <AppPage kicker={kicker} title={t('title')}>
        <Skeleton className="h-96 w-full rounded-28" />
      </AppPage>
    );
  }
  if (state.status === 'notFound' || state.status === 'error') {
    const notFound = state.status === 'notFound';
    return (
      <AppPage kicker={kicker} title={t('title')} back={<BackLink />}>
        <StatePanel
          icon={notFound ? 'document' : 'offline'}
          tone={notFound ? 'sunken' : 'erroTint'}
          title={t(notFound ? 'errors.notFound' : 'errors.title')}
          description={t(notFound ? 'errors.notFoundBody' : 'errors.body')}
          {...(state.status === 'error'
            ? { actionLabel: t('errors.retry'), onAction: state.retry }
            : {})}
        />
      </AppPage>
    );
  }
  const { attempt } = state;
  if (attempt.status === 'running') {
    return (
      <AppPage kicker={kicker} title={t('runner.title')} lead={t('runner.lead')}>
        <BlockRunner key={attempt.block.number} attempt={attempt} />
      </AppPage>
    );
  }
  return (
    <AppPage kicker={kicker} title={t('report.title')} back={<BackLink />}>
      <ReportSummary report={attempt.report} />
      <ReviewList items={attempt.report.review} />
    </AppPage>
  );
}
