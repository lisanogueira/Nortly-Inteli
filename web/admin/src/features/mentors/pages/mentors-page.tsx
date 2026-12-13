import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { TextField } from '@/shared/ui/text-field';
import { StatePanel } from '@/shared/ui/state-panel';
import { MentorTable } from '../components/mentor-table';
import { useMentors } from '../hooks/use-mentors';
const filters = ['pending', 'verified', 'refused'] as const;
export function MentorsPage() {
  const { t } = useTranslation('adminMentors');
  const vm = useMentors();
  return (
    <AdminPage title={t('title')} kicker={t('kicker')}>
      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Button
            key={filter}
            variant={vm.filter === filter ? 'ink' : 'white'}
            size="sm"
            onClick={() => {
              vm.setFilter(filter);
            }}
          >
            {t(filter)}
          </Button>
        ))}
      </div>
      <TextField
        label={t('search')}
        type="search"
        value={vm.search}
        onChange={(event) => {
          vm.setSearch(event.target.value);
        }}
      />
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
        <StatePanel icon="users" title={t('empty')} description={t('emptyLead')} />
      ) : (
        <>
          <MentorTable rows={vm.rows} />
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
      <Card className="flex flex-col gap-2">
        <h2 className="text-t3 font-extrabold">{t('guide')}</h2>
        <p className="text-ink-2">{t('guidance')}</p>
      </Card>
    </AdminPage>
  );
}
