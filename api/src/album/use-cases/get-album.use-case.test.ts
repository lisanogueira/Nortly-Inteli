import { albumKit } from '../../../test/album-setup';
import { GetAlbumUseCase } from './get-album.use-case';

it('returns the synced album of the user', async () => {
  const kit = albumKit();
  const album = await new GetAlbumUseCase(kit.database, kit.clock, kit.builder).execute('u1');
  expect(album).toMatchObject({ total: 13, unlockedCount: 1 });
  expect(kit.unlocks.rows.get('u1:welcome')?.unlockedAt).toEqual(kit.clock.now());
});
