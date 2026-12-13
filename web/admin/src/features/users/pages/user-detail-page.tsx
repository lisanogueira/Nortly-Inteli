import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { UserActionForm } from '../components/user-action-form';
import { UserSanctions } from '../components/user-sanctions';
import { UserStatusChip } from '../components/user-status-chip';
import { UserSummary } from '../components/user-summary';
import { QueryState } from '../components/query-state';
import { useUserActions } from '../hooks/use-user-actions';
import { useUserDetail } from '../hooks/use-user-detail';
import type { AdminUserDetail } from '../interfaces/user.interface';

function UserContent({ item }: { item: AdminUserDetail }) {
  const { t } = useTranslation('adminUsers');
  const actions = useUserActions(item);
  return (
    <AdminPage
      title={item.name}
      kicker={t('detailKicker')}
      lead={item.email}
      actions={
        <>
          <UserStatusChip status={item.status} />
          <Link to="/usuarios" className="font-bold text-teal-deep underline">
            {t('back')}
          </Link>
        </>
      }
    >
      <div className="grid gap-5 xl:grid-cols-2">
        <UserSummary item={item} />
        {item.availableActions.length > 0 ? (
          <UserActionForm model={actions} actions={item.availableActions} />
        ) : (
          <p role="status" className="rounded-28 bg-sunken p-6">
            {t('closedNotice')}
          </p>
        )}
      </div>
      <UserSanctions item={item} />
    </AdminPage>
  );
}

export function UserDetailPage({ userId }: { userId: string }) {
  const { t } = useTranslation('adminUsers');
  const model = useUserDetail(userId);
  if (model.status !== 'success')
    return (
      <AdminPage title={t('detailKicker')}>
        <QueryState
          status={model.status}
          {...(model.status === 'error' ? { retry: model.retry } : {})}
        />
      </AdminPage>
    );
  return <UserContent item={model.item} />;
}
