import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { HistoryList } from '../components/history-list';
import { RulesCard } from '../components/rules-card';
import { useSimuladoHome } from '../hooks/use-simulado-home';

export function SimuladoPage() {
  const { t } = useTranslation('simulado');
  const state = useSimuladoHome();
  const shell = { kicker: t('kicker'), title: t('title'), lead: t('lead') };
  if (state.status === 'loading') {
    return (
      <AppPage {...shell}>
        <Skeleton className="h-64 w-full rounded-28" />
      </AppPage>
    );
  }
  if (state.status === 'error') {
    return (
      <AppPage {...shell}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('errors.title')}
          description={t('errors.body')}
          actionLabel={t('errors.retry')}
          onAction={state.retry}
        />
      </AppPage>
    );
  }
  return (
    <AppPage {...shell}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <RulesCard
          resumeLabel={state.running !== undefined}
          loading={state.starting}
          onStart={state.start}
        />
        <HistoryList attempts={state.attempts} />
      </div>
    </AppPage>
  );
}
