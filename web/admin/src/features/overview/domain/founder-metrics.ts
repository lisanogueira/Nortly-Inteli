import type { OverviewMetric } from '../interfaces/overview.interface';

export const founderMetricIds = ['decisions_7d', 'signups_7d', 'active_learners_7d'] as const;

export function withMissingMetrics(
  metrics: OverviewMetric[],
  isFounder: boolean,
): OverviewMetric[] {
  if (!isFounder) return metrics;
  const missing = founderMetricIds
    .filter((id) => !metrics.some((metric) => metric.id === id))
    .map((id): OverviewMetric => ({ id, label: id, value: null, definition: '', period: null }));
  return [...metrics, ...missing];
}
