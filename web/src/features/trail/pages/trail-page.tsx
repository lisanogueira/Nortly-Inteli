import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { StatePanel } from '@/shared/ui/state-panel';
import { PathCard } from '../components/path-card';
import { StageBanner } from '../components/stage-banner';
import { TrailList } from '../components/trail-list';
import { TrailShortcuts } from '../components/trail-shortcuts';
import { TrailSkeleton } from '../components/trail-skeleton';
import { useTrailPage } from '../hooks/use-trail-page';
import { useTrailScroll } from '../hooks/use-trail-scroll';

export function TrailPage() {
  const { t } = useTranslation('trail');
  const page = useTrailPage();
  const scroll = useTrailScroll(page.status === 'success');

  if (page.status === 'loading') {
    return (
      <AppPage kicker={page.kicker} title={t('title')} fullStatsOnPhone>
        <TrailSkeleton />
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage kicker={page.kicker} title={t('title')} fullStatsOnPhone>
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
      <AppPage kicker={page.kicker} title={t('title')} fullStatsOnPhone>
        <StatePanel
          icon="shield"
          tone="violetTint"
          title={t('empty.title')}
          description={t('empty.body', { career: page.careerName })}
        />
      </AppPage>
    );
  }
  return (
    <AppPage kicker={page.kicker} title={t('title')} fullStatsOnPhone>
      <div data-tour="stage">
        <StageBanner
          careerId={page.trail.career.id}
          careerName={page.trail.career.name}
          stage={page.stage}
          currentTask={page.trail.tasks.find((task) => task.status === 'current') ?? null}
        />
      </div>
      <TrailShortcuts />
      <div data-tour="path" className="md:hidden">
        <TrailList trail={page.trail} />
      </div>
      <div data-tour="path" data-ink-cards="" className="hidden md:block">
        <PathCard
          trail={page.trail}
          regionRef={scroll.regionRef}
          canPrevious={scroll.canPrevious}
          canNext={scroll.canNext}
          onPrevious={scroll.scrollPrevious}
          onNext={scroll.scrollNext}
        />
      </div>
    </AppPage>
  );
}
