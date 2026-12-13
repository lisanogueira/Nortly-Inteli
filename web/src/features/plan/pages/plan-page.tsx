import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { StatePanel } from '@/shared/ui/state-panel';
import { PlanSkeleton } from '../components/plan-skeleton';
import { usePlanPage } from '../hooks/use-plan-page';
import { PlanView } from './plan-view';

export function PlanPage() {
  const { t } = useTranslation('plan');
  const page = usePlanPage();

  if (page.status === 'loading') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')}>
        <PlanSkeleton />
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
  return (
    <AppPage kicker={t('kicker')} title={t('title')}>
      <PlanView plan={page.plan} />
    </AppPage>
  );
}
