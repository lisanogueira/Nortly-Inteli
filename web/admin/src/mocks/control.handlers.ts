import { http, HttpResponse } from 'msw';
import { settingsHandlers } from './settings.handlers';
import { audit } from './control-fixtures/team-fixture';
import { teamHandlers } from './team.handlers';
import { mockGate, scenarioOf } from './access';
import { mentors, proposals } from './content.handlers';
import { cases, day } from './operations-fixtures/operations-store';

const hour = 60 * 60 * 1000;

function failure(request: Request) {
  return scenarioOf(request) === 'error'
    ? HttpResponse.json({ message: 'Falha simulada. Tente novamente.' }, { status: 500 })
    : null;
}

export const controlHandlers = [
  ...settingsHandlers,
  ...teamHandlers,
  http.get('/__admin/overview', ({ request }) => {
    const denied = mockGate(request) ?? failure(request);
    if (denied) return denied;
    const now = Date.now();
    const generatedAt = new Date(now).toISOString();
    if (scenarioOf(request) === 'empty')
      return HttpResponse.json({ generatedAt, queues: [], metrics: [], activity: [] });
    const founder = !mockGate(request, true);
    const pendingMentors = mentors.filter((item) => item.status === 'pending').length;
    const trailsInReview = proposals.filter((item) => item.status === 'review').length;
    const openCases = cases.filter((item) => item.status === 'open').length;
    const period = {
      from: new Date(now - 7 * day).toISOString(),
      to: generatedAt,
    };
    return HttpResponse.json({
      generatedAt,
      queues: [
        {
          id: 'mentorships',
          count: pendingMentors,
          overdue: Math.min(pendingMentors, 1),
          oldestDueAt: pendingMentors ? new Date(now - 1 * day).toISOString() : null,
          href: '/mentores',
        },
        {
          id: 'mentor_trails',
          count: trailsInReview,
          overdue: 0,
          oldestDueAt: trailsInReview ? new Date(now + 2 * day).toISOString() : null,
          href: '/trilhas',
        },
        {
          id: 'cases',
          count: openCases,
          overdue: Math.min(openCases, 1),
          oldestDueAt: openCases ? new Date(now - 4 * hour).toISOString() : null,
          href: '/denuncias',
        },
      ],
      metrics: founder
        ? [
            {
              id: 'decisions_7d',
              label: 'Decisões da equipe',
              value: audit.length,
              definition: 'Decisões administrativas registradas na auditoria nos últimos 7 dias',
              period,
            },
            {
              id: 'signups_7d',
              label: 'Contas novas',
              value: 312,
              definition: 'Contas criadas nos últimos 7 dias',
              period,
            },
            {
              id: 'active_learners_7d',
              label: 'Pessoas estudando',
              value: 2480,
              definition: 'Pessoas distintas com atividade de estudo nos últimos 7 dias',
              period,
            },
          ]
        : [],
      activity: audit
        .filter(
          (event) => founder || ['mentorship', 'mentor_trail', 'case'].includes(event.target.type),
        )
        .slice(0, 5)
        .map((event) => ({
          id: event.id,
          action: event.action,
          actor: event.actor ? { id: event.actor.id, name: event.actor.name } : null,
          target: { type: event.target.type, id: event.target.id },
          at: event.at,
        })),
    });
  }),
  http.get('/__admin/audit', ({ request }) => {
    const denied = mockGate(request, true) ?? failure(request);
    if (denied) return denied;
    if (scenarioOf(request) === 'empty') return HttpResponse.json({ items: [], nextCursor: null });
    const params = new URL(request.url).searchParams;
    const action = params.get('action')?.toLowerCase();
    const targetType = params.get('targetType');
    const from = params.get('from');
    const to = params.get('to');
    const limit = Number(params.get('limit') ?? 20);
    const offset = Number(params.get('cursor') ?? 0);
    const filtered = audit.filter(
      (event) =>
        (!action || event.action.toLowerCase().includes(action)) &&
        (!targetType || event.target.type === targetType) &&
        (!from || event.at >= from) &&
        (!to || event.at <= to),
    );
    const items = filtered.slice(offset, offset + limit);
    return HttpResponse.json({
      items,
      nextCursor: offset + limit < filtered.length ? String(offset + limit) : null,
    });
  }),
];
