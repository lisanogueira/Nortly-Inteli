import { jpegDataUrl } from '../../test/avatar';
import { profileKit } from '../../test/profile-setup';
import { Avatars } from './avatars';
import { parseAvatarDataUrl } from './domain/avatar-image';

it('maps keys to public urls', () => {
  const { avatars } = profileKit();
  expect(avatars.urlOf(null)).toBeNull();
  expect(avatars.urlOf('avatars/a/b.jpg')).toBe('https://files.nortly.test/avatars/a/b.jpg');
});

it('logs and swallows a failing discard', async () => {
  const kit = profileKit();
  const warn = vi.fn();
  const avatars = new Avatars(kit.profileRepository, kit.objectStorage, { warn });
  kit.objectStorage.failRemove = true;
  await expect(avatars.discard('avatars/a/b.jpg')).resolves.toBeUndefined();
  expect(warn).toHaveBeenCalledOnce();
  await expect(avatars.discard(null)).resolves.toBeUndefined();
});

it('reports the own url after a replace', async () => {
  const kit = profileKit();
  const image = parseAvatarDataUrl(jpegDataUrl());
  if (!image) throw new Error('fixture');
  const replaced = await kit.avatars.replace(null as never, 'ana', image, new Date());
  await expect(kit.avatars.ownUrl(null as never, 'ana')).resolves.toBe(replaced.url);
  expect(replaced.previousKey).toBeNull();
});

it('locks the avatar before reading the previous key', async () => {
  const kit = profileKit();
  const image = parseAvatarDataUrl(jpegDataUrl());
  if (!image) throw new Error('fixture');
  await kit.avatars.replace(null as never, 'ana', image, new Date());
  expect(kit.profileRepository.calls).toEqual(['lockAvatar', 'findAvatarKey', 'saveAvatarKey']);
});
