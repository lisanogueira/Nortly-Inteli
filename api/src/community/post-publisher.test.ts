import { communityKit } from '../../test/community-setup';

const at = new Date('2026-10-21T15:00:00Z');

function publish(text: string, tag: string, stickerId: string | null = null) {
  const kit = communityKit();
  return {
    kit,
    result: kit.database.transaction((tx) =>
      kit.publisher.publish(tx, 'ana', { text, tag, stickerId }, at),
    ),
  };
}

it('stores a trimmed post with an allowed tag', async () => {
  const { kit, result } = publish('  Olá  ', 'eixo-perfil', 'welcome');
  const id = await result;
  expect(kit.posts.posts[0]).toMatchObject({
    id,
    authorId: 'ana',
    text: 'Olá',
    tag: 'eixo-perfil',
    stickerId: 'welcome',
    createdAt: at,
  });
});

it.each([
  ['blank text', '   ', 'duvida'],
  ['text over the limit', 'a'.repeat(1001), 'duvida'],
  ['unpublished career tag', 'Oi', 'simulado-adaptativo'],
])('rejects %s', async (_name, text, tag) => {
  const { result } = publish(text, tag);
  await expect(result).rejects.toMatchObject({ code: 'invalid_post' });
});

it('knows who has published', async () => {
  const { kit, result } = publish('Oi', 'duvida');
  await result;
  expect(await kit.database.transaction((tx) => kit.publisher.hasPublished(tx, 'ana'))).toBe(true);
  expect(await kit.database.transaction((tx) => kit.publisher.hasPublished(tx, 'bia'))).toBe(false);
});
