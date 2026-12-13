import { adminHttp } from '@admin/shared/lib/http';
import { overviewDtoSchema, type OverviewDto } from '../schemas/overview.schema';
import type { Overview, OverviewQueue } from '../interfaces/overview.interface';

function byOldestDue(first: OverviewQueue, second: OverviewQueue): number {
  return (first.oldestDueAt ?? '').localeCompare(second.oldestDueAt ?? '');
}

function toOverview(dto: OverviewDto): Overview {
  const queues = dto.queues.map(({ id, count, overdue, oldestDueAt }) => ({
    id,
    count,
    overdue,
    oldestDueAt,
  }));
  return {
    generatedAt: dto.generatedAt,
    queues,
    priorities: queues.filter((queue) => queue.overdue > 0).sort(byOldestDue),
    metrics: dto.metrics.map((metric) => ({
      id: metric.id,
      label: metric.label,
      value: metric.value ?? null,
      definition: metric.definition,
      period: metric.period ?? null,
    })),
    activity: dto.activity.map((item) => ({
      id: item.id,
      action: item.action,
      actorName: item.actor?.name ?? null,
      targetType: item.target.type,
      at: item.at,
    })),
  };
}

export const overviewService = {
  get: async (): Promise<Overview> => {
    const result = await adminHttp.get<unknown>('/overview');
    return toOverview(overviewDtoSchema.parse(result.data));
  },
};
