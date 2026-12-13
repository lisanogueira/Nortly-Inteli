import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { ProfileError } from '../components/profile-error';
import { ProfileSkeleton } from '../components/profile-skeleton';
import { useNotificationsPage } from '../hooks/use-notifications-page';
import { NotificationsView } from './notifications-view';

export function NotificationsPage() {
  const { t } = useTranslation('profile');
  const page = useNotificationsPage();
  return (
    <AppPage
      kicker={t('notifications.kicker')}
      title={t('notifications.title')}
      back={
        <Link to="/perfil" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
          <Icon name="back" size={20} />
          {t('backToProfile')}
        </Link>
      }
    >
      {page.status === 'loading' ? <ProfileSkeleton /> : null}
      {page.status === 'error' ? <ProfileError onRetry={page.retry} /> : null}
      {page.status === 'success' ? (
        <NotificationsView
          preferences={page.preferences}
          center={page.center}
          streakBanner={page.streakBanner}
        />
      ) : null}
    </AppPage>
  );
}
