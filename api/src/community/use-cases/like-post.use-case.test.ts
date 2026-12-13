import { communityKit } from '../../../test/community-setup';

it('toggles the like and counts it', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  const post = await kit.publishPost.execute('ana', { text: 'Oi', tag: 'duvida' });
  expect(await kit.likePost.execute('ana', post.id)).toEqual({ liked: true, likes: 1 });
  expect(await kit.likePost.execute('ana', post.id)).toEqual({ liked: false, likes: 0 });
});

it('answers not found for unknown or removed posts', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  await expect(kit.likePost.execute('ana', 'ghost')).rejects.toMatchObject({
    code: 'post_not_found',
  });
  const post = await kit.publishPost.execute('ana', { text: 'Oi', tag: 'duvida' });
  const stored = kit.posts.posts[0];
  if (stored) stored.removed = true;
  await expect(kit.likePost.execute('ana', post.id)).rejects.toMatchObject({
    code: 'post_not_found',
  });
});

it('answers not found for a post hidden from the viewer', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  const post = await kit.publishPost.execute('bia', { text: 'Oi', tag: 'duvida' });
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  await expect(kit.likePost.execute('ana', post.id)).rejects.toMatchObject({
    code: 'post_not_found',
  });
  expect(await kit.likePost.execute('bia', post.id)).toEqual({ liked: true, likes: 1 });
});
