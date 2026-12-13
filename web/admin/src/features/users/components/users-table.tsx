import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@/shared/lib/format';
import type { AdminUserItem } from '../interfaces/user.interface';
import { UserStatusChip } from './user-status-chip';

export function UsersTable({ rows }: { rows: AdminUserItem[] }) {
  const { t } = useTranslation('adminUsers');
  return (
    <div className="overflow-x-auto rounded-28 bg-surface">
      <table className="w-full min-w-[700px] text-left">
        <thead className="text-sm text-muted">
          <tr>
            <th className="px-6 py-4">{t('person')}</th>
            <th>{t('plan')}</th>
            <th>{t('createdAt')}</th>
            <th>{t('status')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-line">
              <td className="px-6 py-5">
                <p className="font-bold">{row.name}</p>
                <p className="text-sm text-muted">{row.email}</p>
              </td>
              <td>{t(`plans.${row.plan}`)}</td>
              <td>{formatDate(row.createdAt)}</td>
              <td>
                <UserStatusChip status={row.status} />
              </td>
              <td className="px-6">
                <Link
                  to="/usuarios/$userId"
                  params={{ userId: row.id }}
                  className="font-bold text-teal-deep"
                >
                  {t('openItem')}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
