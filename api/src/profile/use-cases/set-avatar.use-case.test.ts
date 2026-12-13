import { jpegDataUrl, pngDataUrl } from '../../../test/avatar';
import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase, type FakeDatabase } from '../../../test/fakes/database';
import { profileKit } from '../../../test/profile-setup';
import { SetAvatarUseCase } from './set-avatar.use-case';

function setup() {
  const kit = profileKit();
  const useCase = new SetAvatarUseCase(fakeDatabase(), new FakeClock(), kit.avatars);
  return { ...kit, useCase };
}

it('stores the image under the user prefix and saves the key', async () => {
  const { useCase, objectStorage, profileRepository } = setup();
  const { avatarUrl } = await useCase.execute('ana', jpegDataUrl());
  const key = await profileRepository.findAvatarKey(null, 'ana');
  expect(key).toMatch(/^avatars\/ana\/[0-9a-z]{26}\.jpg$/);
  expect(avatarUrl).toBe(`https://files.nortly.test/${key}`);
  expect(objectStorage.objects.get(key ?? '')?.contentType).toBe('image/jpeg');
});

it('deletes the previous object after the second upload', async () => {
  const { useCase, objectStorage, profileRepository } = setup();
  await useCase.execute('ana', jpegDataUrl());
  const first = await profileRepository.findAvatarKey(null, 'ana');
  await useCase.execute('ana', pngDataUrl());
  const second = await profileRepository.findAvatarKey(null, 'ana');
  expect(second).not.toBe(first);
  expect([...objectStorage.objects.keys()]).toEqual([second]);
});

it('keeps the new avatar when removing the old object fails', async () => {
  const { useCase, objectStorage, profileRepository } = setup();
  await useCase.execute('ana', jpegDataUrl());
  objectStorage.failRemove = true;
  const { avatarUrl } = await useCase.execute('ana', jpegDataUrl());
  const key = await profileRepository.findAvatarKey(null, 'ana');
  expect(avatarUrl).toContain(key ?? '');
});

it('rejects an invalid image without touching the storage', async () => {
  const { useCase, objectStorage } = setup();
  await expect(useCase.execute('ana', 'data:image/gif;base64,R0lG')).rejects.toMatchObject({
    status: 422,
    code: 'invalid_avatar',
  });
  expect(objectStorage.objects.size).toBe(0);
});

it('discards the new object when saving the key fails', async () => {
  const { useCase, objectStorage, profileRepository } = setup();
  vi.spyOn(profileRepository, 'saveAvatarKey').mockRejectedValue(new Error('db down'));
  await expect(useCase.execute('ana', jpegDataUrl())).rejects.toThrow('db down');
  expect(objectStorage.objects.size).toBe(0);
});

it('discards the new object when the transaction fails after the upload', async () => {
  const kit = profileKit();
  const base = fakeDatabase();
  const failing: FakeDatabase = {
    transaction: async (fn) => {
      await base.transaction(fn);
      throw new Error('commit failed');
    },
  };
  const useCase = new SetAvatarUseCase(failing, new FakeClock(), kit.avatars);
  await expect(useCase.execute('ana', jpegDataUrl())).rejects.toThrow('commit failed');
  expect(kit.objectStorage.objects.size).toBe(0);
});
