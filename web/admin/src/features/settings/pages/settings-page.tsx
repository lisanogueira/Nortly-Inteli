import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { useSettings } from '../hooks/use-settings';
import { FlagSection } from '../components/flag-section';
import { NoticeSection } from '../components/notice-section';
import { PartnerSection } from '../components/partner-section';

export function SettingsPage() {
  const { t } = useTranslation('adminSettings');
  const state = useSettings();
  if (state.status === 'loading')
    return (
      <AdminPage title={t('title')}>
        <p role="status">{t('loading')}</p>
      </AdminPage>
    );
  if (state.status === 'error')
    return (
      <AdminPage title={t('title')}>
        <p role="alert">{t('error')}</p>
        <Button onClick={state.retry}>{t('retry')}</Button>
      </AdminPage>
    );
  return (
    <AdminPage title={t('title')} kicker={t('kicker')}>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <PartnerSection partners={state.data.partners} />
        <FlagSection flags={state.data.flags} />
      </div>
      <NoticeSection settings={state.data} />
      <section className="rounded-28 bg-surface p-7">
        <h2 className="font-bold">{t('billing')}</h2>
        <p className="text-sm text-muted">{t('billingLead')}</p>
      </section>
    </AdminPage>
  );
}
