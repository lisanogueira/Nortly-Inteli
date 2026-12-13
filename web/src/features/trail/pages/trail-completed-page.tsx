import { Link, Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { StatePanel } from '@/shared/ui/state-panel';
import { CompletedHero } from '../components/completed-hero';
import { CompletedNextSteps } from '../components/completed-next-steps';
import { CompletedSkeleton } from '../components/completed-skeleton';
import { CompletedStickerCard } from '../components/completed-sticker-card';
import { useTrailCompleted } from '../hooks/use-trail-completed';

export function TrailCompletedPage() {
  const { t } = useTranslation('trail');
  const page = useTrailCompleted();
  const title = t('completed.title');

  if (page.status === 'loading') {
    return (
      <AppPage kicker={t('completed.kickerFallback')} title={title}>
        <CompletedSkeleton />
      </AppPage>
    );
  }
  if (page.status === 'notCompleted') return <Navigate to="/" replace />;
  if (page.status === 'error') {
    return (
      <AppPage kicker={t('completed.kickerFallback')} title={title}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('completed.error.title')}
          description={t('completed.error.body')}
          actionLabel={t('completed.error.retry')}
          onAction={page.retry}
        />
      </AppPage>
    );
  }
  const kicker = page.userName
    ? t('completed.kicker', { name: page.userName })
    : t('completed.kickerFallback');
  return (
    <AppPage kicker={kicker} title={title}>
      <CompletedHero completion={page.completion} />
      <CompletedStickerCard />
      <CompletedNextSteps aiMonthlyLimit={page.aiMonthlyLimit} />
      <div>
        <Link to="/" className={buttonVariants()}>
          {t('completed.back')}
        </Link>
      </div>
    </AppPage>
  );
}
