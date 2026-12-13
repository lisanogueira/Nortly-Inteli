import { jpegDataUrl } from '../../../test/avatar';
import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { profileKit } from '../../../test/profile-setup';
import { RemoveAvatarUseCase } from './remove-avatar.use-case';
import { SetAvatarUseCase } from './set-avatar.use-case';

it('clears the key and deletes the object', async () => {
  const kit = profileKit();
  await new SetAvatarUseCase(fakeDatabase(), new FakeClock(), kit.avatars).execute(
    'ana',
    jpegDataUrl(),
  );
  const remove = new RemoveAvatarUseCase(fakeDatabase(), kit.avatars);
  await expect(remove.execute('ana')).resolves.toEqual({ avatarUrl: null });
  expect(kit.objectStorage.objects.size).toBe(0);
  await expect(kit.profileRepository.findAvatarKey(null, 'ana')).resolves.toBeNull();
});

it('answers null when there is no avatar', async () => {
  const kit = profileKit();
  const remove = new RemoveAvatarUseCase(fakeDatabase(), kit.avatars);
  await expect(remove.execute('ana')).resolves.toEqual({ avatarUrl: null });
});
