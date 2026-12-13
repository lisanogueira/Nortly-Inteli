import { AppPage } from '@/features/shell';
import { useTranslation } from 'react-i18next';
import { NotFoundState } from '../components/not-found-state';

export function NotFoundPage() {
  const { t } = useTranslation('states');
  return (
    <AppPage kicker={t('notFound.kicker')} title={t('notFound.pageTitle')}>
      <NotFoundState />
    </AppPage>
  );
}
