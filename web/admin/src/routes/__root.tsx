import { createRootRoute, Outlet, Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { StatePanel } from '@/shared/ui/state-panel';
function NotFound() {
  const { t } = useTranslation('admin');
  return (
    <main className="p-8">
      <StatePanel icon="info" title={t('states.notFound')} description={t('states.errorBody')}>
        <Link to="/">{t('states.home')}</Link>
      </StatePanel>
    </main>
  );
}
export const Route = createRootRoute({ component: Outlet, notFoundComponent: NotFound });
