import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import type { ProposalListItem } from '../interfaces/proposal.interface';
import { ProposalStatusChip } from './proposal-status-chip';

export function ProposalTable({ rows }: { rows: ProposalListItem[] }) {
  const { t } = useTranslation('adminTrails');
  return (
    <div className="overflow-x-auto rounded-28 bg-surface">
      <table className="w-full min-w-[720px] text-left">
        <thead className="text-sm text-muted">
          <tr>
            <th className="px-6 py-4">{t('proposal')}</th>
            <th>{t('career')}</th>
            <th>{t('sent')}</th>
            <th>{t('situation')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-line">
              <td className="px-6 py-5">
                <p className="font-bold">{row.name}</p>
                <p className="text-sm text-muted">{row.mentor.name}</p>
              </td>
              <td>{row.career.name}</td>
              <td>{formatDate(row.submittedAt)}</td>
              <td>
                <div className="flex flex-col items-start gap-1">
                  <ProposalStatusChip status={row.status} />
                  {row.decidedAt ? (
                    <span className="text-sm text-muted">{formatDateTime(row.decidedAt)}</span>
                  ) : null}
                </div>
              </td>
              <td className="px-6">
                <Link
                  to="/trilhas/$trailId/revisar"
                  params={{ trailId: row.id }}
                  className="font-bold text-teal-deep"
                >
                  {t('reviewAction')}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
