import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatDate, formatNumber } from '@/shared/lib/format';
import type { CaseListItem } from '../interfaces/case.interface';
import { CaseDeadlineChip } from './case-deadline-chip';

export function CasesTable({ rows }: { rows: CaseListItem[] }) {
  const { t } = useTranslation('adminModeration');
  return (
    <div className="overflow-x-auto rounded-28 bg-surface">
      <table className="w-full min-w-[640px] text-left">
        <thead className="text-sm text-muted">
          <tr>
            <th className="px-6 py-4">{t('content')}</th>
            <th>{t('openedAt')}</th>
            <th>{t('deadline')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-line">
              <td className="px-6 py-5">
                <p className="font-bold">{t(`targets.${row.targetType}`)}</p>
                <p className="text-sm text-muted">
                  {t('reportSummary', {
                    count: formatNumber(row.reportCount),
                    reason: t(`reasons.${row.topReason}`, { defaultValue: row.topReason }),
                  })}
                </p>
              </td>
              <td>{formatDate(row.openedAt)}</td>
              <td>
                <CaseDeadlineChip item={row} />
              </td>
              <td className="px-6">
                <Link
                  to="/denuncias/$reportId"
                  params={{ reportId: row.id }}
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
