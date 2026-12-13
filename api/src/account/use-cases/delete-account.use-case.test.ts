import { accountKit } from '../../../test/account-setup';
import { jpegDataUrl } from '../../../test/avatar';
import { addRoom } from '../../../test/rooms-setup';
import { parseAvatarDataUrl } from '../../profile';

async function setup() {
  const kit = accountKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  await kit.identities.link(null, { id: 'i1', userId: 'ana', provider: 'google', subject: 'g' });
  await kit.tokens.create(null, {
    id: 't1',
    userId: 'ana',
    tokenHash: 'h',
    familyId: 'f',
    expiresAt: new Date('2026-12-01T00:00:00Z'),
  });
  const post = await kit.publishPost.execute('ana', { text: 'Da Ana', tag: 'duvida' });
  await kit.replyToPost.execute('bia', post.id, { text: 'Resposta da Bia' });
  await addRoom(kit, 'anas', 'ana', -10);
  await kit.joinRoom.execute('bia', 'anas');
  return { kit, post };
}

it('closes the account, hides the content and forgets the actor', async () => {
  const { kit, post } = await setup();
  await expect(kit.deleteAccount.execute('bia', 'EXCLUIR')).resolves.toEqual({
    ok: true,
    purgeWithinDays: 30,
  });
  expect(kit.users.closedAt.has('bia')).toBe(true);
  expect(kit.replies.replies).toEqual([]);
  expect(kit.notifications.notifications.rows).toEqual([]);
  expect(kit.presences.presences.size).toBe(0);
  expect(kit.posts.posts.find((p) => p.id === post.id)?.removed).toBe(false);
});

it('removes the posts and cancels the rooms of the closed member', async () => {
  const { kit, post } = await setup();
  await kit.deleteAccount.execute('ana', ' EXCLUIR ');
  expect(kit.posts.posts.find((p) => p.id === post.id)).toMatchObject({ removed: true, text: '' });
  expect(kit.rooms.rooms.find((room) => room.id === 'anas')?.cancelledAt).not.toBeNull();
  expect(kit.identities.identities).toEqual([]);
  expect(kit.tokens.tokens[0]?.revokedAt).not.toBeNull();
  expect(kit.users.users.find((u) => u.id === 'ana')?.email).toBe(
    'closed-ana@closed.nortly.invalid',
  );
});

it('requires the confirmation word and changes nothing without it', async () => {
  const { kit } = await setup();
  await expect(kit.deleteAccount.execute('ana', 'excluir')).rejects.toMatchObject({
    status: 422,
    code: 'confirmation_required',
  });
  expect(kit.users.closedAt.size).toBe(0);
  expect(kit.identities.identities).toHaveLength(1);
});

it('removes the avatar object of the closed account', async () => {
  const { kit } = await setup();
  const image = parseAvatarDataUrl(jpegDataUrl());
  if (!image) throw new Error('fixture');
  const { key } = await kit.database.transaction((tx) =>
    kit.avatars.replace(tx, 'ana', image, new Date()),
  );
  expect(kit.objectStorage.objects.has(key)).toBe(true);
  await kit.deleteAccount.execute('ana', 'EXCLUIR');
  expect(kit.objectStorage.objects.size).toBe(0);
  await expect(kit.profileRepository.findAvatarKey(null, 'ana')).resolves.toBeNull();
});

it('ends the active subscription of the closed account', async () => {
  const { kit } = await setup();
  await kit.subscriptionRows.create(null, {
    id: 's1',
    userId: 'ana',
    method: 'card',
    cardLast4: '4242',
    priceCents: 1990,
    startedAt: new Date('2026-10-01T15:00:00Z'),
    renewsAt: new Date('2026-11-01T15:00:00Z'),
  });
  await kit.deleteAccount.execute('ana', 'EXCLUIR');
  expect(kit.subscriptionRows.rows[0]?.endedAt).toEqual(kit.clock.now());
});

it('invalidates the cached access right after the commit', async () => {
  const { kit } = await setup();
  await kit.deleteAccount.execute('bia', 'EXCLUIR');
  expect(kit.accessEvents).toEqual(['commit', 'invalidate:bia']);
});
