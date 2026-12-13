import { albumKit } from '../../../test/album-setup';
import { communityKit } from '../../../test/community-setup';
import { ShareStickerUseCase } from './share-sticker.use-case';

function setup() {
  const album = albumKit();
  const community = communityKit();
  const useCase = new ShareStickerUseCase(
    album.database,
    album.clock,
    album.builder,
    community.publisher,
  );
  return { album, community, useCase };
}

it('publishes a conquista post carrying the sticker', async () => {
  const { community, useCase } = setup();
  const result = await useCase.execute('u1', 'welcome', '  Comecei!  ');
  expect(community.posts.posts).toHaveLength(1);
  expect(community.posts.posts[0]).toMatchObject({
    id: result.postId,
    authorId: 'u1',
    text: 'Comecei!',
    tag: 'conquista',
    stickerId: 'welcome',
  });
});

it('checks the lock before validating the text', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('u1', 'fire-week', '')).rejects.toMatchObject({
    code: 'sticker_locked',
  });
});

it('answers not found for an unknown sticker', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('u1', 'xyz', 'Oi')).rejects.toMatchObject({
    code: 'sticker_not_found',
  });
});

it('rejects blank and oversized texts for an unlocked sticker', async () => {
  const { useCase } = setup();
  for (const text of ['   ', 'a'.repeat(1001)]) {
    await expect(useCase.execute('u1', 'welcome', text)).rejects.toMatchObject({
      code: 'invalid_post',
    });
  }
});
