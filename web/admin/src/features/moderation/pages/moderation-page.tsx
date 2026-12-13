import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { StatePanel } from '@/shared/ui/state-panel';
import { CaseFilters } from '../components/case-filters';
import { CasesTable } from '../components/cases-table';
import { useCases } from '../hooks/use-cases';

export function ModerationPage() {
  const { t } = useTranslation('adminModeration');
  const vm = useCases();
  return (
    <AdminPage title={t('title')} kicker={t('kicker')} lead={t('lead')}>
      <CaseFilters filters={vm.filters} onChange={vm.change} />
      {vm.status === 'loading' ? (
        <p role="status">{t('loading')}</p>
      ) : vm.status === 'error' ? (
        <StatePanel
          icon="warning"
          title={t('error')}
          description={t('failure')}
          actionLabel={t('retry')}
          onAction={() => void vm.query.refetch()}
        />
      ) : vm.status === 'empty' ? (
        <StatePanel icon="flag" title={t('empty')} description={t('emptyLead')} />
      ) : (
        <>
          <CasesTable rows={vm.rows} />
          {vm.query.hasNextPage && (
            <Button
              variant="secondary"
              loading={vm.query.isFetchingNextPage}
              onClick={() => void vm.query.fetchNextPage()}
            >
              {t('loadMore')}
            </Button>
          )}
        </>
      )}
      <section className="rounded-28 bg-surface p-6 text-ink-2">{t('privacy')}</section>
    </AdminPage>
  );
}
