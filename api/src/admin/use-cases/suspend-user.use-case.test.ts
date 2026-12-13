import { founderActor } from '../../../test/admin-cases-setup';
import { adminUsersKit } from '../../../test/admin-users-setup';
import { RecordingAccessCache, committingDatabase } from '../../../test/fakes/access-cache';
import { SuspendUserUseCase } from './suspend-user.use-case';

function setup() {
  const kit = adminUsersKit();
  const events: string[] = [];
  const accessCache = new RecordingAccessCache(events);
  kit.directoryRows.add({ id: 'u1', name: 'Ana' });
  const useCase = new SuspendUserUseCase(
    committingDatabase(kit.database, events),
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.access.access,
    kit.userDetails,
    accessCache,
  );
  const run = (
    body: { days: number; reason: string; version: number },
    key = 'key-00000001',
    userId = 'u1',
  ) => useCase.execute({ userId, body, idempotencyKey: key, actor: founderActor });
  return { ...kit, run, events };
}

const reason = 'Reincidência em conteúdo ofensivo';

it('suspends for the requested days and answers the updated detail', async () => {
  const { run, clock } = setup();
  const detail = await run({ days: 10, reason, version: 1 });
  expect(detail).toMatchObject({ id: 'u1', status: 'suspended', version: 2 });
  expect(detail.sanctions).toEqual([
    expect.objectContaining({
      kind: 'suspension',
      reason,
      startsAt: clock.now().toISOString(),
      endsAt: new Date(clock.now().getTime() + 10 * 86_400_000).toISOString(),
      liftedAt: null,
    }),
  ]);
});

it('revokes the refresh tokens of the student', async () => {
  const { run, access } = setup();
  await access.tokens.create(null, {
    id: 't1',
    userId: 'u1',
    tokenHash: 'h',
    familyId: 'f',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  });
  await run({ days: 1, reason, version: 1 });
  expect(access.tokens.tokens[0]?.revokedAt).not.toBeNull();
});

it('rejects a stale version with the current one', async () => {
  const { run } = setup();
  await expect(run({ days: 3, reason, version: 5 })).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1, status: 'open' },
  });
});

it('refuses a banned, closed or unknown account', async () => {
  const { run, directoryRows, access, clock } = setup();
  directoryRows.add({ id: 'u2', closedAt: new Date('2026-10-01T00:00:00Z') });
  const body = { days: 3, reason, version: 1 };
  await expect(run(body, 'key-00000002', 'u2')).rejects.toMatchObject({ code: 'account_closed' });
  await expect(run(body, 'key-00000003', 'ghost')).rejects.toMatchObject({
    status: 404,
    code: 'user_not_found',
  });
  await access.access.ban(
    access.tx,
    { userId: 'u1', reason, caseId: null, actorId: 's', expectedVersion: null },
    clock.now(),
  );
  await expect(run({ ...body, version: 2 }, 'key-00000004')).rejects.toMatchObject({
    code: 'already_banned',
  });
});

it('replays the stored answer and records one account.suspended event', async () => {
  const { run, audits, access } = setup();
  const body = { days: 3, reason, version: 1 };
  const first = await run(body);
  const second = await run(body);
  expect(second).toEqual(first);
  expect(audits.events.filter((event) => event.action === 'account.suspended')).toHaveLength(1);
  expect(access.sanctions.sanctions).toHaveLength(1);
  await expect(run({ ...body, days: 4 })).rejects.toMatchObject({ code: 'idempotency_conflict' });
});

it('writes the audit event without leaking anything beyond the reason', async () => {
  const { run, audits } = setup();
  await run({ days: 3, reason, version: 1 });
  expect(audits.events.find((event) => event.action === 'account.suspended')).toMatchObject({
    actorId: founderActor.id,
    actorRole: 'founder',
    targetType: 'account',
    targetId: 'u1',
    reason,
    before: { version: 1 },
    after: { status: 'suspended', version: 2 },
  });
});

it('invalidates the cached access after commit', async () => {
  const { run, events } = setup();
  await run({ days: 3, reason, version: 1 });
  expect(events).toEqual(['commit', 'invalidate:u1']);
});
