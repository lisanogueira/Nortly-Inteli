import { useTranslation } from 'react-i18next';
import { formatDate, formatNumber } from '@/shared/lib/format';
import type { OverviewMetric } from '../interfaces/overview.interface';

function MetricCard({ metric }: { metric: OverviewMetric }) {
  const { t } = useTranslation('adminOverview');
  const known = t(`metricLabels.${metric.id}`, { defaultValue: metric.label });
  return (
    <div className="flex flex-col gap-2 rounded-28 bg-surface p-6">
      <span className="text-kick">{known}</span>
      {metric.value === null ? (
        <>
          <strong className="text-t2" aria-label={t('unavailable')}>
            {t('unavailableValue')}
          </strong>
          <span className="text-sm text-muted">{t('unavailable')}</span>
        </>
      ) : (
        <>
          <strong className="text-t2">{formatNumber(metric.value)}</strong>
          <span className="text-sm text-muted">{metric.definition}</span>
          {metric.period ? (
            <span className="text-sm text-muted">
              {t('period', {
                from: formatDate(metric.period.from),
                to: formatDate(metric.period.to),
              })}
            </span>
          ) : null}
        </>
      )}
    </div>
  );
}

export function OverviewMetrics({ metrics }: { metrics: OverviewMetric[] }) {
  const { t } = useTranslation('adminOverview');
  if (metrics.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-t2 font-extrabold">{t('metrics')}</h2>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </div>
    </section>
  );
}
