import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatNumber, formatRelativeTime } from '@/shared/lib/format';
import type { OverviewQueue, QueueId } from '../interfaces/overview.interface';

const queueRoutes = {
  mentorships: '/mentores',
  mentor_trails: '/trilhas',
  cases: '/denuncias',
} as const satisfies Record<QueueId, string>;

function QueueDetail({ queue }: { queue: OverviewQueue }) {
  const { t } = useTranslation('adminOverview');
  return (
    <span className="text-sm text-muted">
      {queue.overdue > 0
        ? t('overdue', { count: queue.overdue, formatted: formatNumber(queue.overdue) })
        : t('noneOverdue')}
      {queue.oldestDueAt
        ? ` · ${t('oldestDue', { when: formatRelativeTime(queue.oldestDueAt) })}`
        : ''}
    </span>
  );
}

export function OverviewQueues({ queues }: { queues: OverviewQueue[] }) {
  const { t } = useTranslation('adminOverview');
  return (
    <div aria-label={t('queues')} className="grid gap-5 md:grid-cols-3">
      {queues.map((queue) => (
        <Link
          className="flex flex-col gap-2 rounded-28 bg-surface p-7 text-ink"
          to={queueRoutes[queue.id]}
          key={queue.id}
        >
          <span className="text-kick font-bold">{t(`queueLabels.${queue.id}`)}</span>
          <strong className="text-t1">{formatNumber(queue.count)}</strong>
          <QueueDetail queue={queue} />
        </Link>
      ))}
    </div>
  );
}

export function OverviewPriorities({ queues }: { queues: OverviewQueue[] }) {
  const { t } = useTranslation('adminOverview');
  return (
    <section className="flex flex-col gap-4 rounded-28 bg-teal p-7">
      <h2 className="text-t2 font-extrabold">{t('priorities')}</h2>
      {queues.length === 0 ? <p>{t('nothingOverdue')}</p> : null}
      {queues.map((queue) => (
        <Link
          className="flex flex-wrap items-center justify-between gap-3 rounded-20 bg-surface p-5 text-ink"
          to={queueRoutes[queue.id]}
          key={queue.id}
        >
          <strong>{t(`queueLabels.${queue.id}`)}</strong>
          <QueueDetail queue={queue} />
        </Link>
      ))}
    </section>
  );
}
