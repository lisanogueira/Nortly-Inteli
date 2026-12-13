import { auditKit } from '../../../test/audit-setup';
import { FakeStaffMemberRepository } from '../../../test/fakes/staff-member-repository';
import { ListAuditUseCase } from './list-audit.use-case';

async function setup() {
  const kit = auditKit();
  const members = new FakeStaffMemberRepository();
  const rita = await members.insert(null, {
    id: '01jbstaff00000000000000001',
    email: 'rita@nortly.dev',
    name: 'Rita',
    role: 'reviewer',
    createdAt: kit.clock.now(),
  });
  const record = (action: string, at: string, actorId: string | null, actorRole: string | null) =>
    kit.database.transaction((tx) =>
      kit.auditTrail.record(tx, {
        actorId,
        actorRole,
        action,
        targetType: 'mentorship',
        targetId: 'u1',
        reason: action === 'mentorship.decided' ? 'Perfil incompleto demais' : null,
        before: { status: 'pending', version: 1 },
        after: { status: 'refused', version: 2 },
        requestId: 'req-1',
        at: new Date(at),
      }),
    );
  await record('staff.bootstrapped', '2026-10-20T10:00:00.000Z', null, null);
  await record('mentorship.decided', '2026-10-21T10:00:00.000Z', rita.id, 'reviewer');
  await record('mentorship.decision_undone', '2026-10-22T10:00:00.000Z', 'ghost', 'founder');
  return { ...kit, rita, useCase: new ListAuditUseCase(kit.database, kit.auditTrail, members) };
}

it('lists events newest first with the actor resolved from the staff', async () => {
  const { useCase, rita } = await setup();
  const page = await useCase.execute({ limit: 20 });
  expect(page.items.map((item) => item.action)).toEqual([
    'mentorship.decision_undone',
    'mentorship.decided',
    'staff.bootstrapped',
  ]);
  expect(page.items[1]?.id).toMatch(/^[0-9a-z]{26}$/);
  expect(page.items[1]).toEqual({
    id: page.items[1]?.id,
    at: '2026-10-21T10:00:00.000Z',
    action: 'mentorship.decided',
    actor: { id: rita.id, name: 'Rita', role: 'reviewer' },
    target: { type: 'mentorship', id: 'u1', label: null },
    reason: 'Perfil incompleto demais',
    before: { status: 'pending', version: 1 },
    after: { status: 'refused', version: 2 },
  });
  expect(page.items[0]?.actor).toEqual({ id: 'ghost', name: null, role: 'founder' });
  expect(page.items[2]?.actor).toBeNull();
  expect(page.nextCursor).toBeNull();
});

it('filters by actor, action, target and period and pages with the cursor', async () => {
  const { useCase, rita } = await setup();
  const byActor = await useCase.execute({ actorId: rita.id, limit: 20 });
  expect(byActor.items.map((item) => item.action)).toEqual(['mentorship.decided']);
  const byAction = await useCase.execute({ action: 'staff.bootstrapped', limit: 20 });
  expect(byAction.items).toHaveLength(1);
  const byTarget = await useCase.execute({ targetType: 'mentorship', targetId: 'u2', limit: 20 });
  expect(byTarget.items).toHaveLength(0);
  const byPeriod = await useCase.execute({
    from: new Date('2026-10-21T00:00:00Z'),
    to: new Date('2026-10-21T23:59:59Z'),
    limit: 20,
  });
  expect(byPeriod.items.map((item) => item.action)).toEqual(['mentorship.decided']);
  const first = await useCase.execute({ limit: 2 });
  const second = await useCase.execute({ limit: 2, cursor: first.nextCursor ?? '' });
  expect(second.items.map((item) => item.action)).toEqual(['staff.bootstrapped']);
});
