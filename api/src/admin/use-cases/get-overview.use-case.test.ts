import { adminOverviewKit } from '../../../test/admin-overview-setup';
import { reportOf } from '../../../test/moderation-setup';
import { reviewDeadline } from '../../mentorship';
import { GetOverviewUseCase } from './get-overview.use-case';
import { ListCasesUseCase } from './list-cases.use-case';
import { ListMentorshipsUseCase } from './list-mentorships.use-case';

const day = 86_400_000;

function setup() {
  const kit = adminOverviewKit();
  const useCase = new GetOverviewUseCase(
    kit.database,
    kit.clock,
    kit.reviews,
    kit.trailReviews,
    kit.cases.moderation,
    kit.auditTrail,
    kit.directory,
    kit.studyDays,
    kit.members,
  );
  const daysAgo = (days: number) => new Date(kit.clock.now().getTime() - days * day);
  const record = (action: string, actorId: string | null, at: Date, targetType = 'case') =>
    kit.database.transaction((tx) =>
      kit.auditTrail.record(tx, {
        actorId,
        actorRole: null,
        action,
        targetType,
        targetId: `${action}-${at.getTime()}`,
        requestId: null,
        at,
      }),
    );
  return { ...kit, useCase, daysAgo, record };
}

type Kit = ReturnType<typeof setup>;

async function seedQueues(kit: Kit) {
  const late = kit.daysAgo(12);
  const fresh = kit.daysAgo(1);
  for (const [userId, submittedAt] of [
    ['m-late', late],
    ['m-fresh', fresh],
  ] as const) {
    kit.mentorships.records.set(userId, {
      userId,
      status: 'pending',
      jobTitle: 'Analista',
      reason: 'Quero ajudar quem começa.',
      linkedinUrl: 'linkedin.com/in/x',
      bio: '',
      submittedAt,
      decidedAt: null,
      version: 2,
      currentApplicationId: `app-${userId}`,
    });
    kit.mentorships.people.set(userId, { name: userId, email: `${userId}@nortly.dev` });
  }
  for (const id of ['t1', 't2']) {
    await kit.trails.create(null, {
      id,
      mentorId: 'm1',
      name: `Trilha ${id}`,
      careerId: 'eixo-perfil',
      steps: ['A'],
      submittedAt: fresh,
    });
  }
  for (const [id, openedAt] of [
    ['p-late', kit.daysAgo(5)],
    ['p-fresh', kit.daysAgo(0)],
  ] as const) {
    await kit.database.transaction((tx) =>
      kit.cases.moderation.open(tx, reportOf({ target: { type: 'post', id } }), openedAt),
    );
  }
  return { late, fresh };
}

it('counts the three queues with overdue and the oldest due date', async () => {
  const kit = setup();
  const { late } = await seedQueues(kit);
  const overview = await kit.useCase.execute('founder');
  expect(overview.generatedAt).toBe(kit.clock.now().toISOString());
  expect(overview.queues).toEqual([
    {
      id: 'mentorships',
      count: 2,
      overdue: 1,
      oldestDueAt: reviewDeadline(late).toISOString(),
      href: '/mentores',
    },
    { id: 'mentor_trails', count: 2, overdue: 0, oldestDueAt: null, href: '/trilhas' },
    {
      id: 'cases',
      count: 2,
      overdue: 1,
      oldestDueAt: new Date(kit.daysAgo(5).getTime() + 48 * 3_600_000).toISOString(),
      href: '/denuncias',
    },
  ]);
});

it('matches the counts of the mentorship and case lists', async () => {
  const kit = setup();
  await seedQueues(kit);
  const overview = await kit.useCase.execute('reviewer');
  const mentorships = await new ListMentorshipsUseCase(kit.database, kit.reviews).execute({
    status: 'pending',
    limit: 50,
  });
  const caseList = new ListCasesUseCase(kit.database, kit.clock, kit.cases.moderation);
  const open = await caseList.execute({ status: 'open', overdue: false, limit: 50 });
  const overdue = await caseList.execute({ overdue: true, limit: 50 });
  expect(overview.queues[0]?.count).toBe(mentorships.items.length);
  expect(overview.queues[2]?.count).toBe(open.items.length);
  expect(overview.queues[2]?.overdue).toBe(overdue.items.length);
});

it('shows empty queues without inventing dates', async () => {
  const kit = setup();
  const overview = await kit.useCase.execute('founder');
  expect(overview.queues.map((queue) => [queue.count, queue.overdue, queue.oldestDueAt])).toEqual([
    [0, 0, null],
    [0, 0, null],
    [0, 0, null],
  ]);
});

describe('metrics', () => {
  it('gives the founder the three defined metrics for the last seven days', async () => {
    const kit = setup();
    await kit.record('mentorship.decided', 's1', kit.daysAgo(2), 'mentorship');
    await kit.record('case.decided', 's1', kit.daysAgo(6), 'case');
    await kit.record('mentor_trail.decided', 's1', kit.daysAgo(8), 'mentor_trail');
    await kit.record('catalog.published', 's1', kit.daysAgo(1), 'career');
    kit.directoryRows.add({ id: 'u1', createdAt: kit.daysAgo(3) });
    kit.directoryRows.add({ id: 'u2', createdAt: kit.daysAgo(9) });
    kit.studyActivities.activities.push(
      ...['u1', 'u1', 'u3'].map((userId, index) => ({
        id: `a${index}`,
        userId,
        kind: 'task' as const,
        day: '2026-10-20',
        activeSeconds: null,
        occurredAt: kit.daysAgo(1),
      })),
      {
        id: 'old',
        userId: 'u4',
        kind: 'task' as const,
        day: '2026-10-01',
        activeSeconds: null,
        occurredAt: kit.daysAgo(20),
      },
    );
    const { metrics } = await kit.useCase.execute('founder');
    expect(metrics.map((metric) => [metric.id, metric.value])).toEqual([
      ['decisions_7d', 2],
      ['signups_7d', 1],
      ['active_learners_7d', 2],
    ]);
    for (const metric of metrics) {
      expect(metric.definition.length).toBeGreaterThan(10);
      expect(metric.period).toEqual({
        from: kit.daysAgo(7).toISOString(),
        to: kit.clock.now().toISOString(),
      });
    }
  });

  it('gives the reviewer an empty list', async () => {
    const kit = setup();
    await expect(kit.useCase.execute('reviewer')).resolves.toMatchObject({ metrics: [] });
  });
});

describe('activity', () => {
  async function seedActivity(kit: Kit) {
    await kit.addActor('Revisora');
    await kit.record('mentorship.decided', 'staff-reviewer', kit.daysAgo(3), 'mentorship');
    await kit.record('staff.signed_in', 'staff-reviewer', kit.daysAgo(2), 'staff_member');
    await kit.record('catalog.published', 'staff-reviewer', kit.daysAgo(1), 'career');
    await kit.record('case.decided', 'unknown-actor', kit.daysAgo(0), 'case');
  }

  it('shows the founder every event, newest first, with the actor name', async () => {
    const kit = setup();
    await seedActivity(kit);
    const { activity } = await kit.useCase.execute('founder');
    expect(activity.map((item) => item.action)).toEqual([
      'case.decided',
      'catalog.published',
      'staff.signed_in',
      'mentorship.decided',
    ]);
    expect(activity[1]).toMatchObject({
      actor: { id: 'staff-reviewer', name: 'Revisora' },
      target: { type: 'career' },
    });
    expect(activity[0]?.actor).toBeNull();
  });

  it('filters the reviewer to mentorship, proposal and case events', async () => {
    const kit = setup();
    await seedActivity(kit);
    const { activity } = await kit.useCase.execute('reviewer');
    expect(activity.map((item) => item.action)).toEqual(['case.decided', 'mentorship.decided']);
  });

  it('limits the list to the ten latest events', async () => {
    const kit = setup();
    for (let index = 0; index < 12; index += 1) {
      await kit.record('case.decided', null, kit.daysAgo(index / 24), 'case');
    }
    const { activity } = await kit.useCase.execute('founder');
    expect(activity).toHaveLength(10);
  });
});
