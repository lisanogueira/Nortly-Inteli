import { communityKit } from '../../../test/community-setup';

async function scene() {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  kit.addPerson('caio', 'Caio');
  const post = await kit.publishPost.execute('caio', { text: 'Oi', tag: 'duvida' });
  const reply = await kit.replyToPost.execute('bia', post.id, { text: 'Olá' });
  return { kit, post, reply };
}

it('toggles a reply like and answers not found for unknown replies', async () => {
  const { kit, post, reply } = await scene();
  expect(await kit.likeReply.execute('ana', post.id, reply.id)).toEqual({ liked: true, likes: 1 });
  expect(await kit.likeReply.execute('ana', post.id, reply.id)).toEqual({
    liked: false,
    likes: 0,
  });
  await expect(kit.likeReply.execute('ana', post.id, 'ghost')).rejects.toMatchObject({
    code: 'reply_not_found',
  });
});

it('answers not found for a reply by a blocked author', async () => {
  const { kit, post, reply } = await scene();
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  await expect(kit.likeReply.execute('ana', post.id, reply.id)).rejects.toMatchObject({
    code: 'reply_not_found',
  });
  expect(await kit.likeReply.execute('caio', post.id, reply.id)).toEqual({ liked: true, likes: 1 });
});

it('answers not found for a reply the viewer reported', async () => {
  const { kit, post, reply } = await scene();
  kit.reports.targets.add(`reply:${reply.id}`);
  await kit.reportContent.execute('ana', {
    targetType: 'reply',
    targetId: reply.id,
    reason: 'spam',
  });
  await expect(kit.likeReply.execute('ana', post.id, reply.id)).rejects.toMatchObject({
    code: 'reply_not_found',
  });
});

it('answers not found when the post itself is hidden from the viewer', async () => {
  const { kit, post, reply } = await scene();
  await kit.blockPerson.execute('ana', { userId: 'caio' });
  await expect(kit.likeReply.execute('ana', post.id, reply.id)).rejects.toMatchObject({
    code: 'reply_not_found',
  });
});
