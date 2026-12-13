import { communityKit } from '../../../test/community-setup';

it('returns the published post as seen by the author', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  const post = await kit.publishPost.execute('ana', { text: ' Dúvida ', tag: 'duvida' });
  expect(post).toMatchObject({
    text: 'Dúvida',
    tag: 'duvida',
    sticker: null,
    likes: 0,
    liked: false,
    replyCount: 0,
    author: { id: 'ana', isMe: true, careerId: 'eixo-prova' },
  });
});

it.each(['   ', 'a'.repeat(1001)])('rejects invalid text %#', async (text) => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  await expect(kit.publishPost.execute('ana', { text, tag: 'duvida' })).rejects.toMatchObject({
    code: 'invalid_post',
  });
});

it('rejects an unpublished career tag', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  await expect(
    kit.publishPost.execute('ana', { text: 'Oi', tag: 'simulado-adaptativo' }),
  ).rejects.toMatchObject({ code: 'invalid_post' });
});
