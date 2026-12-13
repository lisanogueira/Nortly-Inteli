import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { useOverview } from '../hooks/use-overview';
import { OverviewActivity } from '../components/overview-activity';
import { OverviewMetrics } from '../components/overview-metrics';
import { OverviewPriorities, OverviewQueues } from '../components/overview-queues';

export function OverviewPage() {
  const { t } = useTranslation('adminOverview');
  const state = useOverview();
  if (state.status === 'loading')
    return (
      <AdminPage title={t('title')}>
        <p role="status">{t('loading')}</p>
      </AdminPage>
    );
  if (state.status === 'error' || state.status === 'empty')
    return (
      <AdminPage title={t('title')}>
        <p role={state.status === 'error' ? 'alert' : 'status'}>{t(state.status)}</p>
        <Button onClick={state.retry}>{t('retry')}</Button>
      </AdminPage>
    );
  return (
    <AdminPage title={t('title')} kicker={t('kicker')}>
      <OverviewQueues queues={state.data.queues} />
      <OverviewPriorities queues={state.data.priorities} />
      <OverviewMetrics metrics={state.data.metrics} />
      <div className="grid gap-5 lg:grid-cols-2">
        <OverviewActivity activity={state.data.activity} showAuditLink={state.isFounder} />
        <section className="flex flex-col gap-3 rounded-28 bg-surface p-7">
          <h2 className="text-t3 font-bold">{t('privacyTitle')}</h2>
          <p className="text-lead text-ink-2">{t('privacy')}</p>
        </section>
      </div>
    </AdminPage>
  );
}
