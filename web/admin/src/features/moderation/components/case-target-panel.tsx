import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import { formatDateTime, formatNumber } from '@/shared/lib/format';
import { useAdminSession } from '@admin/features/auth';
import type { CaseDetail } from '../interfaces/case.interface';

export function CaseTargetPanel({ item }: { item: CaseDetail }) {
  const { t } = useTranslation('adminModeration');
  const { session } = useAdminSession();
  const { target, authorHistory } = item;
  return (
    <section className="flex flex-col gap-5 rounded-28 bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-t2 font-extrabold">{t(`targets.${item.targetType}`)}</h2>
        <Chip tone="erro">
          {t('reportSummary', {
            count: formatNumber(item.reportCount),
            reason: t(`reasons.${item.topReason}`, { defaultValue: item.topReason }),
          })}
        </Chip>
      </div>
      {target.available ? (
        <div className="rounded-20 bg-sunken p-6">
          {target.author ? <strong>{target.author.name}</strong> : null}
          <p className="mt-3 text-lead break-words">{target.excerpt}</p>
          {target.context ? <p className="mt-3 text-sm text-muted">{target.context}</p> : null}
          {target.createdAt ? (
            <p className="mt-3 text-sm text-muted">
              {t('publishedAt', { date: formatDateTime(target.createdAt) })}
            </p>
          ) : null}
        </div>
      ) : (
        <p role="status" className="rounded-20 bg-sunken p-6 text-ink-2">
          {t('targetUnavailable')}
        </p>
      )}
      <ul className="flex flex-wrap gap-2">
        {item.reasons.map((entry) => (
          <li key={entry.reason}>
            <Chip>
              {t('reasonCount', {
                reason: t(`reasons.${entry.reason}`),
                count: formatNumber(entry.count),
              })}
            </Chip>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <p>{t('previousCases', { count: formatNumber(authorHistory.previousCases) })}</p>
        {authorHistory.activeSanction ? (
          <p className="font-bold text-erro-deep">
            {authorHistory.activeSanction.endsAt
              ? t('sanctionUntil', {
                  kind: t(`sanctions.${authorHistory.activeSanction.kind}`),
                  date: formatDateTime(authorHistory.activeSanction.endsAt),
                })
              : t(`sanctions.${authorHistory.activeSanction.kind}`)}
          </p>
        ) : null}
      </div>
      {session?.role === 'founder' && target.author ? (
        <Link
          to="/usuarios/$userId"
          params={{ userId: target.author.id }}
          className="font-bold text-teal-deep underline"
        >
          {t('authorAccount')}
        </Link>
      ) : null}
      <p className="text-sm text-muted">{t('evidencePolicy')}</p>
    </section>
  );
}
