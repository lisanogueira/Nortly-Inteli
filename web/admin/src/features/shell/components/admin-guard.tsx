import { Link, Navigate, useLocation } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StatePanel } from '@/shared/ui/state-panel';
import { buttonVariants } from '@/shared/ui/button-variants';
import { useAdminSession } from '@admin/features/auth';
import { firstIntegratedPath, isAreaIntegrated } from '@admin/shared/lib/integrations';
export function AdminGuard({ children }: { children: ReactNode }) {
  const { session, pending, failed, refresh } = useAdminSession();
  const { t } = useTranslation('admin');
  const { pathname } = useLocation();
  if (pending)
    return (
      <div className="p-8" role="status">
        {t('states.loading')}
      </div>
    );
  if (failed)
    return (
      <StatePanel
        icon="offline"
        title={t('states.error')}
        description={t('states.errorBody')}
        actionLabel={t('retry')}
        onAction={refresh}
      />
    );
  if (session?.stage !== 'active') return <Navigate to="/entrar" />;
  if (!isAreaIntegrated(pathname))
    return (
      <div className="p-8">
        <StatePanel
          icon="lock"
          title={t('states.areaUnavailable')}
          description={t('states.areaUnavailableBody')}
        >
          <Link to={firstIntegratedPath} className={buttonVariants({ variant: 'secondary' })}>
            {t('states.mentors')}
          </Link>
        </StatePanel>
      </div>
    );
  if (
    session.role === 'reviewer' &&
    ['/usuarios', '/configuracoes', '/equipe'].some((path) => pathname.startsWith(path))
  )
    return (
      <div className="p-8">
        <StatePanel
          icon="lock"
          title={t('states.forbidden')}
          description={t('states.forbiddenBody')}
        >
          <Link to="/mentores" className={buttonVariants({ variant: 'secondary' })}>
            {t('states.mentors')}
          </Link>
        </StatePanel>
      </div>
    );
  return children;
}
