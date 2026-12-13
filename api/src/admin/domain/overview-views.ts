export type QueueId = 'mentorships' | 'mentor_trails' | 'cases';

export interface QueueViewModel {
  id: QueueId;
  count: number;
  overdue: number;
  oldestDueAt: string | null;
  href: string;
}

export interface QueueFacts {
  count: number;
  overdue: number;
  oldestDueAt: Date | null;
}

const queueRoutes: Record<QueueId, string> = {
  mentorships: '/mentores',
  mentor_trails: '/trilhas',
  cases: '/denuncias',
};

export function queueView(id: QueueId, facts: QueueFacts): QueueViewModel {
  return {
    id,
    count: facts.count,
    overdue: facts.overdue,
    oldestDueAt: facts.oldestDueAt?.toISOString() ?? null,
    href: queueRoutes[id],
  };
}

export function queueFromDeadlines(deadlines: readonly Date[], at: Date): QueueFacts {
  const times = deadlines.map((deadline) => deadline.getTime());
  return {
    count: deadlines.length,
    overdue: times.filter((time) => time < at.getTime()).length,
    oldestDueAt: times.length === 0 ? null : new Date(Math.min(...times)),
  };
}

export const reviewerActivityPrefixes = ['mentorship.', 'mentor_trail.', 'case.'] as const;

export const decisionActions = ['mentorship.decided', 'mentor_trail.decided', 'case.decided'];

export interface MetricViewModel {
  id: string;
  label: string;
  value: number;
  definition: string;
  period: { from: string; to: string };
}

export function metricView(
  id: string,
  label: string,
  definition: string,
  value: number,
  period: { from: Date; to: Date },
): MetricViewModel {
  return {
    id,
    label,
    value,
    definition,
    period: { from: period.from.toISOString(), to: period.to.toISOString() },
  };
}

export const metricDefinitions = {
  decisions_7d: {
    label: 'Decisões administrativas',
    definition:
      'Decisões de mentoria, de proposta de trilha e de denúncia registradas na auditoria nos últimos 7 dias.',
  },
  signups_7d: {
    label: 'Contas criadas',
    definition: 'Contas de alunos criadas nos últimos 7 dias.',
  },
  active_learners_7d: {
    label: 'Alunos ativos',
    definition: 'Alunos distintos com alguma atividade de estudo registrada nos últimos 7 dias.',
  },
} as const;

export interface ActivityEventFacts {
  id: string;
  action: string;
  actorId: string | null;
  targetType: string;
  targetId: string;
  at: Date;
}

export interface ActivityViewModel {
  id: string;
  action: string;
  actor: { id: string; name: string } | null;
  target: { type: string; id: string };
  at: string;
}

export function activityView(
  event: ActivityEventFacts,
  names: ReadonlyMap<string, string>,
): ActivityViewModel {
  const name = event.actorId === null ? undefined : names.get(event.actorId);
  return {
    id: event.id,
    action: event.action,
    actor: event.actorId !== null && name !== undefined ? { id: event.actorId, name } : null,
    target: { type: event.targetType, id: event.targetId },
    at: event.at.toISOString(),
  };
}
