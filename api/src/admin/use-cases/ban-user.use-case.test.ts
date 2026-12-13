import { founderActor } from '../../../test/admin-cases-setup';
import { adminUsersKit } from '../../../test/admin-users-setup';
import { RecordingAccessCache, committingDatabase } from '../../../test/fakes/access-cache';
import { BanUserUseCase } from './ban-user.use-case';

const reason = 'Assédio reiterado a outros alunos';

function setup() {
  const kit = adminUsersKit();
  const events: string[] = [];
  const accessCache = new RecordingAccessCache(events);
  kit.directoryRows.add({ id: 'u1' });
  const useCase = new BanUserUseCase(
    committingDatabase(kit.database, events),
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.access.access,
    kit.userDetails,
    accessCache,
  );
  const run = (version: number, key = 'key-00000001', userId = 'u1') =>
    useCase.execute({
      userId,
      body: { reason, confirmation: 'BANIR', version },
      idempotencyKey: key,
      actor: founderActor,
    });
  return { ...kit, run, events };
}

it('bans the account and answers the updated detail', async () => {
  const { run } = setup();
  const detail = await run(1);
  expect(detail).toMatchObject({ status: 'banned', version: 2 });
  expect(detail.sanctions).toEqual([
    expect.objectContaining({ kind: 'ban', reason, endsAt: null, liftedAt: null }),
  ]);
});

it('revokes the refresh tokens and replaces an active suspension', async () => {
  const { run, access, clock } = setup();
  await access.tokens.create(null, {
    id: 't1',
    userId: 'u1',
    tokenHash: 'h',
    familyId: 'f',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  });
  await access.access.suspend(
    access.tx,
    { userId: 'u1', reason, caseId: null, actorId: 's', expectedVersion: null, days: 7 },
    clock.now(),
  );
  const detail = await run(2);
  expect(access.tokens.tokens[0]?.revokedAt).not.toBeNull();
  expect(detail.sanctions.map((sanction) => [sanction.kind, sanction.liftedAt !== null])).toEqual(
    expect.arrayContaining([
      ['ban', false],
      ['suspension', true],
    ]),
  );
});

it('refuses to ban twice, a closed account and an unknown one', async () => {
  const { run, directoryRows } = setup();
  directoryRows.add({ id: 'u2', closedAt: new Date('2026-10-01T00:00:00Z') });
  await run(1);
  await expect(run(2, 'key-00000002')).rejects.toMatchObject({
    status: 409,
    code: 'already_banned',
  });
  await expect(run(1, 'key-00000003', 'u2')).rejects.toMatchObject({ code: 'account_closed' });
  await expect(run(1, 'key-00000004', 'ghost')).rejects.toMatchObject({
    status: 404,
    code: 'user_not_found',
  });
});

it('rejects a stale version', async () => {
  const { run } = setup();
  await expect(run(4)).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1 },
  });
});

it('records account.banned and replays the stored answer', async () => {
  const { run, audits, access } = setup();
  const first = await run(1);
  const second = await run(1);
  expect(second).toEqual(first);
  expect(access.sanctions.sanctions).toHaveLength(1);
  const events = audits.events.filter((event) => event.action === 'account.banned');
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({
    actorRole: 'founder',
    targetType: 'account',
    targetId: 'u1',
    reason,
    after: { status: 'banned', version: 2 },
  });
});

it('invalidates the cached access after commit', async () => {
  const { run, events } = setup();
  await run(1);
  expect(events).toEqual(['commit', 'invalidate:u1']);
});
