import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { StatePanel } from '@/shared/ui/state-panel';
import { CareerDialog } from '../components/career-dialog';
import { CareerTable } from '../components/career-table';
import { ProposalTable } from '../components/proposal-table';
import { useCareers } from '../hooks/use-careers';
import { useProposals } from '../hooks/use-proposals';
import { useTrailsPage, type TrailsTab } from '../hooks/use-trails-page';
import type { ProposalStatus } from '../interfaces/proposal.interface';

const filters: ProposalStatus[] = ['review', 'approved', 'adjust', 'refused'];
const tabs: TrailsTab[] = ['proposals', 'careers'];

export function TrailsPage() {
  const { t } = useTranslation('adminTrails');
  const page = useTrailsPage();
  const proposals = useProposals();
  const careers = useCareers(page.founder && page.tab === 'careers');
  return (
    <AdminPage
      title={t('title')}
      kicker={t('kicker')}
      actions={
        page.founder && page.tab === 'careers' ? (
          <Button
            onClick={() => {
              careers.setCreating(true);
            }}
          >
            {t('newCareer')}
          </Button>
        ) : null
      }
    >
      {page.founder ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('tabs')}>
          {tabs.map((tab) => (
            <Button
              key={tab}
              size="sm"
              variant={tab === page.tab ? 'ink' : 'white'}
              onClick={() => {
                page.setTab(tab);
              }}
            >
              {t(`${tab}Tab`)}
            </Button>
          ))}
        </div>
      ) : null}
      {page.tab === 'careers' ? (
        <>
          <p className="text-ink-2">{t('careersLead')}</p>
          {careers.status === 'loading' ? (
            <p role="status">{t('loading')}</p>
          ) : careers.status === 'error' ? (
            <StatePanel
              icon="warning"
              title={t('error')}
              description={t('failure')}
              actionLabel={t('retry')}
              onAction={() => void careers.query.refetch()}
            />
          ) : careers.status === 'empty' ? (
            <StatePanel
              icon="trail"
              title={t('careersEmpty')}
              description={t('careersEmptyLead')}
            />
          ) : (
            <CareerTable rows={careers.rows} />
          )}
          <CareerDialog
            open={careers.creating}
            onClose={() => {
              careers.setCreating(false);
            }}
            form={careers.form}
            pending={careers.pending}
            onSubmit={(event) => {
              void careers.submit(event);
            }}
          />
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => (
              <Button
                key={filter}
                size="sm"
                variant={filter === proposals.filter ? 'ink' : 'white'}
                onClick={() => {
                  proposals.setFilter(filter);
                }}
              >
                {t(`proposalFilters.${filter}`)}
              </Button>
            ))}
          </div>
          {proposals.status === 'loading' ? (
            <p role="status">{t('loading')}</p>
          ) : proposals.status === 'error' ? (
            <StatePanel
              icon="warning"
              title={t('error')}
              description={t('failure')}
              actionLabel={t('retry')}
              onAction={() => void proposals.query.refetch()}
            />
          ) : proposals.status === 'empty' ? (
            <StatePanel
              icon="trail"
              title={t('proposalsEmpty')}
              description={t('proposalsEmptyLead')}
            />
          ) : (
            <>
              <ProposalTable rows={proposals.rows} />
              {proposals.query.hasNextPage && (
                <Button
                  variant="secondary"
                  loading={proposals.query.isFetchingNextPage}
                  onClick={() => void proposals.query.fetchNextPage()}
                >
                  {t('loadMore')}
                </Button>
              )}
            </>
          )}
          <Card className="flex flex-col gap-2">
            <p className="text-ink-2">{t('proposalsNotice')}</p>
          </Card>
        </>
      )}
    </AdminPage>
  );
}
