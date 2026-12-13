import { adminCasesKit, caseActor } from '../../../test/admin-cases-setup';
import { RecordingAccessCache, committingDatabase } from '../../../test/fakes/access-cache';
import { reportOf } from '../../../test/moderation-setup';
import type { OpenCaseInput } from '../../moderation';
import type { CaseDecisionBody } from '../dtos/admin-case.dto';
import { DecideCaseUseCase } from './decide-case.use-case';

async function setup(overrides: Partial<OpenCaseInput> = {}) {
  const kit = adminCasesKit();
  const events: string[] = [];
  const accessCache = new RecordingAccessCache(events);
  await kit.addActor();
  kit.access.sanctions.addUser('author-1');
  kit.removals.add({ type: 'post', id: 'post-1' });
  const record = await kit.database.transaction((tx) =>
    kit.cases.moderation.open(tx, reportOf(overrides), kit.clock.now()),
  );
  const useCase = new DecideCaseUseCase(
    committingDatabase(kit.database, events),
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.cases.moderation,
    kit.cases.decisions,
    kit.effects,
    kit.access.access,
    kit.details,
    accessCache,
  );
  const run = (body: CaseDecisionBody, key = 'key-00000001', actor = caseActor) =>
    useCase.execute({ caseId: record.id, body, idempotencyKey: key, actor });
  return { ...kit, record, run, events };
}

const reason = 'Conteúdo ofensivo à comunidade';

it('ignores the case and keeps the content', async () => {
  const { run, removals } = await setup();
  const detail = await run({ action: 'ignore', reason, version: 1 });
  expect(detail).toMatchObject({ status: 'resolved', resolution: 'ignored', version: 2 });
  expect(removals.get({ type: 'post', id: 'post-1' })?.removedAt).toBeNull();
  expect(detail.decisions).toEqual([
    expect.objectContaining({
      action: 'ignore',
      reason,
      actor: { id: caseActor.id, name: 'Revisora' },
    }),
  ]);
  expect(detail.allowedActions).toEqual([]);
  expect(detail.undo).not.toBeNull();
});

it('removes the post for everyone', async () => {
  const { run, removals, clock } = await setup();
  const detail = await run({ action: 'remove', reason, version: 1 });
  expect(detail).toMatchObject({ status: 'resolved', resolution: 'removed' });
  expect(removals.get({ type: 'post', id: 'post-1' })?.removedAt).toEqual(clock.now());
});

it('hides a recommendation instead of removing content', async () => {
  const { run, visibility } = await setup({
    target: { type: 'recommendation', id: 'rec-1' },
    authorId: 'mentor-1',
  });
  visibility.known.add('rec-1');
  await run({ action: 'remove', reason, version: 1 });
  expect(visibility.hidden.has('rec-1')).toBe(true);
});

it('suspends the author for seven days with a single sanction', async () => {
  const { run, access, record, clock, removals } = await setup();
  await run({ action: 'suspend', reason, removeContent: false, version: 1 });
  expect(access.sanctions.sanctions).toHaveLength(1);
  expect(access.sanctions.sanctions[0]).toMatchObject({
    userId: 'author-1',
    kind: 'suspension',
    caseId: record.id,
    startsAt: clock.now(),
    endsAt: new Date(clock.now().getTime() + 7 * 86_400_000),
  });
  expect(removals.get({ type: 'post', id: 'post-1' })?.removedAt).toBeNull();
});

it('does not duplicate the sanction when the case had many reports', async () => {
  const { run, access, cases, clock } = await setup();
  await cases.database.transaction((tx) =>
    cases.moderation.open(tx, reportOf({ reason: 'offensive' }), clock.now()),
  );
  await cases.database.transaction((tx) =>
    cases.moderation.open(tx, reportOf({ reason: 'spam' }), clock.now()),
  );
  const detail = await run({ action: 'suspend', reason, removeContent: true, version: 1 });
  expect(detail.reportCount).toBe(3);
  expect(access.sanctions.sanctions).toHaveLength(1);
});

it('also removes the content when asked to', async () => {
  const { run, removals } = await setup();
  const detail = await run({ action: 'suspend', reason, removeContent: true, version: 1 });
  expect(removals.get({ type: 'post', id: 'post-1' })?.removedAt).not.toBeNull();
  expect(detail.decisions[0]?.action).toBe('suspend_remove');
});

it('does not suspend the mentor of a recommendation nor remove a member', async () => {
  const recommendation = await setup({ target: { type: 'recommendation', id: 'rec-1' } });
  await expect(
    recommendation.run({ action: 'suspend', reason, removeContent: false, version: 1 }),
  ).rejects.toMatchObject({ status: 422, code: 'action_not_allowed' });
  const member = await setup({ target: { type: 'member', id: 'author-1' } });
  await expect(member.run({ action: 'remove', reason, version: 1 })).rejects.toMatchObject({
    status: 422,
    code: 'action_not_allowed',
  });
});

it('rejects a stale version and a resolved case', async () => {
  const { run } = await setup();
  await expect(run({ action: 'ignore', reason, version: 7 })).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1, status: 'open' },
  });
  await run({ action: 'ignore', reason, version: 1 });
  await expect(run({ action: 'remove', reason, version: 2 }, 'key-00000002')).rejects.toMatchObject(
    {
      status: 409,
      code: 'case_resolved',
    },
  );
});

it('replays the stored answer and refuses the same key with another payload', async () => {
  const { run, audits, access } = await setup();
  const body = { action: 'suspend' as const, reason, removeContent: false, version: 1 };
  const first = await run(body);
  const second = await run(body);
  expect(second).toEqual(first);
  expect(audits.events.filter((event) => event.action === 'case.decided')).toHaveLength(1);
  expect(access.sanctions.sanctions).toHaveLength(1);
  await expect(run({ action: 'ignore', reason, version: 1 })).rejects.toMatchObject({
    status: 409,
    code: 'idempotency_conflict',
  });
});

it('records the case.decided event without the evidence', async () => {
  const { run, audits, record } = await setup();
  await run({ action: 'remove', reason, version: 1 });
  const event = audits.events.find((entry) => entry.action === 'case.decided');
  expect(event).toMatchObject({
    actorId: caseActor.id,
    targetType: 'case',
    targetId: record.id,
    reason,
    before: { status: 'open', version: 1 },
    after: { status: 'resolved', resolution: 'removed', version: 2 },
  });
  expect(JSON.stringify(event)).not.toContain('Texto denunciado');
});

it('answers 404 for an unknown case', async () => {
  const kit = await setup();
  const { events } = kit;
  const accessCache = new RecordingAccessCache(events);
  const useCase = new DecideCaseUseCase(
    committingDatabase(kit.database, events),
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.cases.moderation,
    kit.cases.decisions,
    kit.effects,
    kit.access.access,
    kit.details,
    accessCache,
  );
  await expect(
    useCase.execute({
      caseId: 'ghost',
      body: { action: 'ignore', reason, version: 1 },
      idempotencyKey: 'key-00000001',
      actor: caseActor,
    }),
  ).rejects.toMatchObject({ status: 404, code: 'case_not_found' });
});

it('invalidates the cached access of the author after a suspension, once committed', async () => {
  const { run, events } = await setup();
  await run({ action: 'suspend', reason, removeContent: false, version: 1 });
  expect(events).toEqual(['commit', 'invalidate:author-1']);
});

it('leaves the cached access alone when no suspension is applied', async () => {
  const { run, events } = await setup();
  await run({ action: 'ignore', reason, version: 1 });
  expect(events).toEqual(['commit']);
});
