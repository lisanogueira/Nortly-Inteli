import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import type { MentorListItem } from '../interfaces/mentor.interface';
export function MentorTable({ rows }: { rows: MentorListItem[] }) {
  const { t } = useTranslation('adminMentors');
  return (
    <div className="overflow-x-auto rounded-28 bg-surface">
      <table className="w-full min-w-[640px] text-left">
        <thead className="text-sm text-muted">
          <tr>
            <th className="px-6 py-4">{t('person')}</th>
            <th>{t('sent')}</th>
            <th>{t('deadline')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.userId} className="border-t border-line">
              <td className="flex items-center gap-4 px-6 py-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-16 bg-violet font-extrabold">
                  {row.name.slice(0, 1)}
                </span>
                <div>
                  <p className="font-bold">{row.name}</p>
                  <p className="text-sm text-muted">{row.jobTitle}</p>
                </div>
              </td>
              <td>{formatDate(row.submittedAt)}</td>
              <td>
                <Chip
                  tone={
                    row.status === 'pending' ? 'brasa' : row.status === 'verified' ? 'teal' : 'erro'
                  }
                >
                  {row.status === 'pending' && row.dueAt
                    ? t('dueAt', { date: formatDate(row.dueAt) })
                    : row.decidedAt
                      ? formatDateTime(row.decidedAt)
                      : t(row.status)}
                </Chip>
              </td>
              <td className="px-6">
                <Link
                  to="/mentores/$userId"
                  params={{ userId: row.userId }}
                  className="font-bold text-teal-deep"
                >
                  {t('open')}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
