import { accountKit } from '../../test/account-setup';
import { jpegDataUrl } from '../../test/avatar';
import { reportOf } from '../../test/moderation-setup';
import { addRoom } from '../../test/rooms-setup';
import { isTargetAvailable } from '../moderation';
import { parseAvatarDataUrl } from '../profile';

async function setup() {
  const kit = accountKit();
  kit.addPerson('ana', 'Ana');
  await kit.identities.link(null, { id: 'i1', userId: 'ana', provider: 'google', subject: 'g' });
  await kit.tokens.create(null, {
    id: 't1',
    userId: 'ana',
    tokenHash: 'h',
    familyId: 'f',
    expiresAt: new Date('2026-12-01T00:00:00Z'),
  });
  return kit;
}

it('closes the account, drops identities and revokes every refresh token', async () => {
  const kit = await setup();
  const at = kit.clock.now();
  await kit.database.transaction((tx) => kit.closure.close(tx, 'ana', at));
  expect(kit.users.closedAt.get('ana')).toEqual(at);
  expect(kit.identities.identities).toEqual([]);
  expect(kit.tokens.tokens[0]?.revokedAt).toEqual(at);
});

it('hides the posts and cancels the rooms of the closed member', async () => {
  const kit = await setup();
  const post = await kit.publishPost.execute('ana', { text: 'Da Ana', tag: 'duvida' });
  await addRoom(kit, 'anas', 'ana', -10);
  await kit.database.transaction((tx) => kit.closure.close(tx, 'ana', kit.clock.now()));
  expect(kit.posts.posts.find((p) => p.id === post.id)).toMatchObject({ removed: true, text: '' });
  expect(kit.rooms.rooms.find((room) => room.id === 'anas')?.cancelledAt).not.toBeNull();
});

it('ends the active subscription of the closed account', async () => {
  const kit = await setup();
  await kit.subscriptionRows.create(null, {
    id: 's1',
    userId: 'ana',
    method: 'card',
    cardLast4: '4242',
    priceCents: 1990,
    startedAt: new Date('2026-10-01T15:00:00Z'),
    renewsAt: new Date('2026-11-01T15:00:00Z'),
  });
  await kit.database.transaction((tx) => kit.closure.close(tx, 'ana', kit.clock.now()));
  expect(kit.subscriptionRows.rows[0]?.endedAt).toEqual(kit.clock.now());
});

it('detaches the avatar in the transaction and removes the object on release', async () => {
  const kit = await setup();
  const image = parseAvatarDataUrl(jpegDataUrl());
  if (!image) throw new Error('fixture');
  const { key } = await kit.database.transaction((tx) =>
    kit.avatars.replace(tx, 'ana', image, new Date()),
  );
  const closed = await kit.database.transaction((tx) =>
    kit.closure.close(tx, 'ana', kit.clock.now()),
  );
  expect(closed).toEqual({ avatarKey: key });
  expect(kit.objectStorage.objects.has(key)).toBe(true);
  await kit.closure.release(closed);
  expect(kit.objectStorage.objects.size).toBe(0);
});

it('has no avatar to release for an account without one', async () => {
  const kit = await setup();
  const closed = await kit.database.transaction((tx) =>
    kit.closure.close(tx, 'ana', kit.clock.now()),
  );
  expect(closed).toEqual({ avatarKey: null });
  await expect(kit.closure.release(closed)).resolves.toBeUndefined();
});

it('forgets the evidence and the author of the moderation cases of the closed member', async () => {
  const kit = await setup();
  await kit.database.transaction((tx) =>
    kit.cases.moderation.open(
      tx,
      reportOf({ authorId: 'ana', target: { type: 'post', id: 'p1' } }),
      kit.clock.now(),
    ),
  );
  await kit.database.transaction((tx) =>
    kit.cases.moderation.open(
      tx,
      reportOf({ authorId: 'bia', target: { type: 'post', id: 'p2' } }),
      kit.clock.now(),
    ),
  );
  await kit.database.transaction((tx) => kit.closure.close(tx, 'ana', kit.clock.now()));
  const [first, second] = kit.cases.repository.cases;
  expect(first).toMatchObject({ authorId: null, evidence: null });
  expect(first && isTargetAvailable(first)).toBe(false);
  expect(second?.authorId).toBe('bia');
  expect(second && isTargetAvailable(second)).toBe(true);
});
