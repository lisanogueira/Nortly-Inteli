import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { StatePanel } from '@/shared/ui/state-panel';
import { TextField } from '@/shared/ui/text-field';
import { UsersTable } from '../components/users-table';
import { useUsers } from '../hooks/use-users';
import type { UserStatus } from '../interfaces/user.interface';

const statuses: UserStatus[] = ['open', 'suspended', 'banned', 'closed'];

export function UsersPage() {
  const { t } = useTranslation('adminUsers');
  const vm = useUsers();
  return (
    <AdminPage title={t('title')} kicker={t('kicker')} lead={t('lead')}>
      <div className="flex flex-wrap gap-2" aria-label={t('filter')}>
        <Button
          size="sm"
          variant={vm.status === null ? 'ink' : 'white'}
          aria-pressed={vm.status === null}
          onClick={() => {
            vm.setStatus(null);
          }}
        >
          {t('filters.all')}
        </Button>
        {statuses.map((status) => (
          <Button
            key={status}
            size="sm"
            variant={vm.status === status ? 'ink' : 'white'}
            aria-pressed={vm.status === status}
            onClick={() => {
              vm.setStatus(status);
            }}
          >
            {t(`statuses.${status}`)}
          </Button>
        ))}
      </div>
      <TextField
        label={t('search')}
        type="search"
        hint={
          vm.searchTooShort ? t('searchTooShort', { count: vm.minimumSearch }) : t('searchHint')
        }
        value={vm.search}
        onChange={(event) => {
          vm.setSearch(event.target.value);
        }}
      />
      {vm.state === 'loading' ? (
        <p role="status">{t('loading')}</p>
      ) : vm.state === 'error' ? (
        <StatePanel
          icon="warning"
          title={t('error')}
          description={t('failure')}
          actionLabel={t('retry')}
          onAction={() => void vm.query.refetch()}
        />
      ) : vm.state === 'empty' ? (
        <StatePanel icon="users" title={t('empty')} description={t('emptyLead')} />
      ) : (
        <>
          <UsersTable rows={vm.rows} />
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
