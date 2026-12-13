import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { CareerSwitchCard } from '../components/career-switch-card';
import { SwitchConfirmDialog } from '../components/switch-confirm-dialog';
import { useSwitchTrailPage } from '../hooks/use-switch-trail-page';

function BackToTrail() {
  const { t } = useTranslation('trail');
  return (
    <Link to="/" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('switch.backToTrail')}
    </Link>
  );
}

export function SwitchTrailPage() {
  const { t } = useTranslation('trail');
  const page = useSwitchTrailPage();
  const kicker = t('switch.kicker');
  const title = t('switch.title');

  if (page.status === 'loading') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTrail />}>
        <Skeleton className="h-48 w-full rounded-28" />
        <Skeleton className="h-48 w-full rounded-28" />
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTrail />}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('switch.error.title')}
          description={t('switch.error.body')}
          actionLabel={t('switch.error.retry')}
          onAction={page.retry}
        />
      </AppPage>
    );
  }
  if (page.status === 'empty') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTrail />}>
        <StatePanel
          icon="info"
          title={t('switch.empty.title')}
          description={t('switch.empty.body')}
        />
      </AppPage>
    );
  }
  return (
    <AppPage kicker={kicker} title={title} back={<BackToTrail />}>
      {page.careers.map((career) => (
        <CareerSwitchCard key={career.id} career={career} onChoose={page.choose} />
      ))}
      <SwitchConfirmDialog
        career={page.pending}
        switching={page.switching}
        onConfirm={page.confirm}
        onCancel={page.cancel}
      />
    </AppPage>
  );
}
