import { founderActor } from '../../../test/admin-cases-setup';
import { adminUsersKit } from '../../../test/admin-users-setup';
import { jpegDataUrl } from '../../../test/avatar';
import { RecordingAccessCache, committingDatabase } from '../../../test/fakes/access-cache';
import { idleTx } from '../../../test/fakes/database';
import { parseAvatarDataUrl } from '../../profile';
import { DeleteUserUseCase } from './delete-user.use-case';

const reason = 'Solicitação formal de exclusão dos dados';

async function setup() {
  const kit = adminUsersKit();
  const events: string[] = [];
  const accessCache = new RecordingAccessCache(events);
  kit.directoryRows.add({ id: 'u1', name: 'Ana' });
  await kit.account.users.create(null, {
    id: 'u1',
    email: 'u1@nortly.dev',
    name: 'Ana',
    provider: 'email',
  });
  kit.account.addPerson('u1', 'Ana');
  const useCase = new DeleteUserUseCase(
    committingDatabase(kit.database, events),
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.access.access,
    kit.closure,
    kit.userDetails,
    accessCache,
  );
  const run = (version: number, key = 'key-00000001', userId = 'u1') =>
    useCase.execute({
      userId,
      body: { reason, confirmation: 'EXCLUIR', version },
      idempotencyKey: key,
      actor: founderActor,
    });
  return { ...kit, run, events };
}

it('closes the account and shows the purge date thirty days ahead', async () => {
  const { run, clock, account } = await setup();
  const detail = await run(1);
  expect(detail).toMatchObject({
    id: 'u1',
    status: 'closed',
    version: 2,
    purgeAt: new Date(clock.now().getTime() + 30 * 86_400_000).toISOString(),
  });
  expect(account.users.closedAt.get('u1')).toEqual(clock.now());
});

it('revokes the sessions of the student', async () => {
  const { run, account, clock } = await setup();
  await account.tokens.create(null, {
    id: 't1',
    userId: 'u1',
    tokenHash: 'h',
    familyId: 'f',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  });
  await run(1);
  expect(account.tokens.tokens[0]?.revokedAt).toEqual(clock.now());
});

it('forgets the moderation evidence of the closed account', async () => {
  const { run, account } = await setup();
  await account.cases.moderation.open(
    idleTx,
    {
      target: { type: 'post', id: 'p1' },
      authorId: 'u1',
      reason: 'spam',
      evidence: { excerpt: 'x', createdAt: null, authorName: 'Ana', context: null },
    },
    new Date(),
  );
  await run(1);
  expect(account.cases.repository.cases[0]).toMatchObject({ authorId: null, evidence: null });
});

it('removes the avatar object after the transaction', async () => {
  const { run, account } = await setup();
  const image = parseAvatarDataUrl(jpegDataUrl());
  if (!image) throw new Error('fixture');
  await account.database.transaction((tx) => account.avatars.replace(tx, 'u1', image, new Date()));
  expect(account.objectStorage.objects.size).toBe(1);
  await run(1);
  expect(account.objectStorage.objects.size).toBe(0);
});

it('records account.deleted once and replays the stored answer', async () => {
  const { run, audits } = await setup();
  const first = await run(1);
  const second = await run(1);
  expect(second).toEqual(first);
  const events = audits.events.filter((event) => event.action === 'account.deleted');
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({
    actorRole: 'founder',
    targetType: 'account',
    targetId: 'u1',
    reason,
    after: { status: 'closed', version: 2 },
  });
});

it('rejects a stale version, a closed account and an unknown one', async () => {
  const { run } = await setup();
  await expect(run(5)).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1 },
  });
  await run(1);
  await expect(run(2, 'key-00000002')).rejects.toMatchObject({ code: 'account_closed' });
  await expect(run(1, 'key-00000003', 'ghost')).rejects.toMatchObject({
    status: 404,
    code: 'user_not_found',
  });
});

it('invalidates the cached access after commit', async () => {
  const { run, events } = await setup();
  await run(1);
  expect(events).toEqual(['commit', 'invalidate:u1']);
});
