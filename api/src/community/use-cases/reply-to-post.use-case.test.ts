import { communityKit } from '../../../test/community-setup';

async function setup() {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  const post = await kit.publishPost.execute('ana', { text: 'Oi', tag: 'duvida' });
  return { kit, post };
}

it('notifies the post author with the name the author sees', async () => {
  const { kit, post } = await setup();
  const reply = await kit.replyToPost.execute('bia', post.id, { text: 'Servidor é a máquina.' });
  expect(reply).toMatchObject({ text: 'Servidor é a máquina.', author: { name: 'Bia' } });
  expect(kit.notifications.notifications.rows).toEqual([
    expect.objectContaining({
      userId: 'ana',
      kind: 'community',
      title: 'Bia respondeu sua conversa',
      body: '“Servidor é a máquina.”',
      dedupeKey: `reply:${reply.id}`,
      actorId: 'bia',
    }),
  ]);
  expect(kit.notifications.sender.sent).toHaveLength(1);
});

it('does not notify when the author replies to their own post', async () => {
  const { kit, post } = await setup();
  await kit.replyToPost.execute('ana', post.id, { text: 'Complemento' });
  expect(kit.notifications.notifications.rows).toHaveLength(0);
});

it('does not notify when the author turned replies off', async () => {
  const { kit, post } = await setup();
  await kit.notifications.preferences.save(null, 'ana', { communityReplies: false });
  await kit.replyToPost.execute('bia', post.id, { text: 'Oi' });
  expect(kit.notifications.notifications.rows).toHaveLength(0);
});

it('does not notify an author who blocked the replier', async () => {
  const { kit, post } = await setup();
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  const reply = await kit.replyToPost.execute('bia', post.id, { text: 'Oi' });
  expect(reply.text).toBe('Oi');
  expect(kit.notifications.notifications.rows).toHaveLength(0);
});

it('answers not found for a post hidden from the replier', async () => {
  const { kit, post } = await setup();
  await kit.blockPerson.execute('bia', { userId: 'ana' });
  await expect(kit.replyToPost.execute('bia', post.id, { text: 'Oi' })).rejects.toMatchObject({
    code: 'post_not_found',
  });
});

it('rejects blank and oversized replies', async () => {
  const { kit, post } = await setup();
  for (const text of ['  ', 'a'.repeat(1001)]) {
    await expect(kit.replyToPost.execute('bia', post.id, { text })).rejects.toMatchObject({
      code: 'invalid_reply',
    });
  }
});

it('answers not found for a missing or removed post', async () => {
  const { kit, post } = await setup();
  await expect(kit.replyToPost.execute('bia', 'ghost', { text: 'Oi' })).rejects.toMatchObject({
    code: 'post_not_found',
  });
  const stored = kit.posts.posts[0];
  if (stored) stored.removed = true;
  await expect(kit.replyToPost.execute('bia', post.id, { text: 'Oi' })).rejects.toMatchObject({
    code: 'post_not_found',
  });
});
