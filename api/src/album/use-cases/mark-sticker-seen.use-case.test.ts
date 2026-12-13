import { albumKit } from '../../../test/album-setup';
import { MarkStickerSeenUseCase } from './mark-sticker-seen.use-case';

function setup() {
  const kit = albumKit();
  return {
    ...kit,
    useCase: new MarkStickerSeenUseCase(kit.database, kit.clock, kit.builder, kit.unlocks),
  };
}

it('marks an unlocked sticker as seen', async () => {
  const { useCase } = setup();
  const album = await useCase.execute('u1', 'welcome');
  expect(album.stickers[0]).toMatchObject({ id: 'welcome', unlocked: true, isNew: false });
});

it('changes nothing for a locked sticker', async () => {
  const { useCase, unlocks } = setup();
  const album = await useCase.execute('u1', 'fire-week');
  expect(album.stickers.find((sticker) => sticker.id === 'fire-week')).toMatchObject({
    unlocked: false,
    isNew: false,
  });
  expect(unlocks.rows.has('u1:fire-week')).toBe(false);
});

it('rejects an unknown sticker', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('u1', 'xyz')).rejects.toMatchObject({
    status: 404,
    code: 'sticker_not_found',
  });
});
