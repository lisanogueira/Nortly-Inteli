import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { BackToProfile } from '../components/back-to-profile';
import { useTrailPage } from '../hooks/use-trail-page';
import { TrailContent } from './trail-content';

export function TrailPage() {
  const { t } = useTranslation('mentorship');
  const page = useTrailPage();
  return (
    <AppPage kicker={t('kicker')} title={t('trail.title')} back={<BackToProfile />}>
      {page.status === 'loading' ? (
        <Skeleton className="h-96 w-full max-w-[960px] rounded-28" />
      ) : null}
      {page.status === 'error' ? (
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={page.retry}
          className="max-w-[960px]"
        />
      ) : null}
      {page.status === 'locked' ? (
        <StatePanel
          icon="shield"
          tone="violetTint"
          title={t('trail.gate.title')}
          description={t('trail.gate.body')}
          actionLabel={t('trail.gate.cta')}
          onAction={page.goToVerification}
          className="max-w-[960px]"
        />
      ) : null}
      {page.status === 'success' ? (
        <div className="flex w-full max-w-[960px] flex-col">
          <TrailContent page={page} />
        </div>
      ) : null}
    </AppPage>
  );
}
