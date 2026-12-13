import { founderActor } from '../../../test/admin-cases-setup';
import { adminUsersKit } from '../../../test/admin-users-setup';
import { RecordingAccessCache, committingDatabase } from '../../../test/fakes/access-cache';
import { ReactivateUserUseCase } from './reactivate-user.use-case';

const reason = 'Apelo aceito pela equipe';

function setup() {
  const kit = adminUsersKit();
  const events: string[] = [];
  const accessCache = new RecordingAccessCache(events);
  kit.directoryRows.add({ id: 'u1' });
  const useCase = new ReactivateUserUseCase(
    committingDatabase(kit.database, events),
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.access.access,
    kit.userDetails,
    accessCache,
  );
  const run = (version: number, key = 'key-00000001') =>
    useCase.execute({
      userId: 'u1',
      body: { reason, version },
      idempotencyKey: key,
      actor: founderActor,
    });
  const suspend = () =>
    kit.access.access.suspend(
      kit.access.tx,
      { userId: 'u1', reason, caseId: null, actorId: 's', expectedVersion: null, days: 7 },
      kit.clock.now(),
    );
  return { ...kit, run, suspend, events };
}

it('lifts the active suspension and answers an open account', async () => {
  const { run, suspend, clock } = setup();
  await suspend();
  const detail = await run(2);
  expect(detail).toMatchObject({ status: 'open', version: 3 });
  expect(detail.sanctions[0]).toMatchObject({ liftedAt: clock.now().toISOString() });
});

it('does not reactivate a banned account', async () => {
  const { run, access, clock } = setup();
  await access.access.ban(
    access.tx,
    { userId: 'u1', reason, caseId: null, actorId: 's', expectedVersion: null },
    clock.now(),
  );
  await expect(run(2)).rejects.toMatchObject({ status: 409, code: 'not_suspended' });
});

it('does not reactivate an open account', async () => {
  const { run } = setup();
  await expect(run(1)).rejects.toMatchObject({ status: 409, code: 'not_suspended' });
});

it('rejects a stale version', async () => {
  const { run, suspend } = setup();
  await suspend();
  await expect(run(1)).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'suspended' },
  });
});

it('records account.reactivated and replays the stored answer', async () => {
  const { run, suspend, audits } = setup();
  await suspend();
  const first = await run(2);
  const second = await run(2);
  expect(second).toEqual(first);
  expect(audits.events.filter((event) => event.action === 'account.reactivated')).toHaveLength(1);
});

it('invalidates the cached access after commit', async () => {
  const { run, suspend, events } = setup();
  await suspend();
  await run(2);
  expect(events).toEqual(['commit', 'invalidate:u1']);
});
