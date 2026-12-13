export type QueueId = 'mentorships' | 'mentor_trails' | 'cases';

export interface OverviewQueue {
  id: QueueId;
  count: number;
  overdue: number;
  oldestDueAt: string | null;
}

export interface MetricPeriod {
  from: string;
  to: string;
}

export interface OverviewMetric {
  id: string;
  label: string;
  value: number | null;
  definition: string;
  period: MetricPeriod | null;
}

export interface OverviewActivity {
  id: string;
  action: string;
  actorName: string | null;
  targetType: string;
  at: string;
}

export interface Overview {
  generatedAt: string;
  queues: OverviewQueue[];
  priorities: OverviewQueue[];
  metrics: OverviewMetric[];
  activity: OverviewActivity[];
}
