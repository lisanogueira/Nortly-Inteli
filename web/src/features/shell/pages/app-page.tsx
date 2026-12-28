import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '../components/page-header';
import { useShellSummary } from '../hooks/use-shell-summary';

export interface AppPageProps {
  kicker: string;
  title: string;
  lead?: string;
  back?: ReactNode;
  children: ReactNode;
}

export function AppPage({ kicker, title, lead, back, children }: AppPageProps) {
  const { t } = useTranslation('shell');
  const state = useShellSummary();
  const summary = state.status === 'success' ? state.summary : null;
  return (
    <main className="box-border flex min-w-0 flex-1 flex-col gap-6 px-4 pt-7 pb-12 sm:px-6 sm:pt-9 lg:px-12">
      {back ? <div className="-mb-3 flex">{back}</div> : null}
      <PageHeader kicker={kicker} title={title} summary={summary} />
      {lead ? <p className="-mt-2 text-lead text-ink-2">{lead}</p> : null}
      {state.status === 'error' ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-20 bg-erro-tint px-5 py-3 text-sm text-ink"
        >
          <Icon name="offline" size={20} className="text-erro-deep" />
          <span className="flex-1">{t('error.title')}</span>
          <Button variant="white" size="sm" onClick={state.retry}>
            {t('error.retry')}
          </Button>
        </div>
      ) : null}
      {children}
    </main>
  );
}
