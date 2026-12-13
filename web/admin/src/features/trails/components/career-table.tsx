import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatDate, formatNumber } from '@/shared/lib/format';
import { Chip } from '@/shared/ui/chip';
import type { CareerItem, CareerState } from '../interfaces/catalog.interface';

const tones = { live: 'teal', paused: 'brasa', preparing: 'neutral' } as const;

export function CareerStateChip({ state }: { state: CareerState }) {
  const { t } = useTranslation('adminTrails');
  return <Chip tone={tones[state]}>{t(`careerState.${state}`)}</Chip>;
}

export function CareerTable({ rows }: { rows: CareerItem[] }) {
  const { t } = useTranslation('adminTrails');
  return (
    <div className="overflow-x-auto rounded-28 bg-surface">
      <table className="w-full min-w-[720px] text-left">
        <thead className="text-sm text-muted">
          <tr>
            <th className="px-6 py-4">{t('career')}</th>
            <th>{t('situation')}</th>
            <th>{t('currentRevision')}</th>
            <th>{t('enrolled')}</th>
            <th>{t('openDrafts')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-line">
              <td className="px-6 py-5 font-bold">{row.name}</td>
              <td>
                <CareerStateChip state={row.state} />
              </td>
              <td>
                {row.currentRevision
                  ? t('revisionLabel', {
                      number: row.currentRevision.number,
                      date: formatDate(row.currentRevision.publishedAt),
                    })
                  : t('noRevision')}
              </td>
              <td>{formatNumber(row.enrolledCount)}</td>
              <td>{formatNumber(row.openDrafts)}</td>
              <td className="px-6">
                <Link
                  to="/trilhas/carreiras/$careerId"
                  params={{ careerId: row.id }}
                  className="font-bold text-teal-deep"
                >
                  {t('manage')}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
