import { fakeDatabase } from '../../test/fakes/database';
import { profileKit } from '../../test/profile-setup';
import { defaultPrivacy } from './domain/privacy';

function setup() {
  const kit = profileKit();
  kit.identityRepository.people.set('bia', {
    id: 'bia',
    name: 'Bia',
    careerId: 'eixo-perfil',
    avatarKey: 'avatars/bia/1.jpg',
    privacy: { ...defaultPrivacy, showCareer: false },
  });
  return kit;
}

it('applies privacy for the viewer and skips ids without an open account', async () => {
  const { publicProfiles } = setup();
  const identities = await fakeDatabase().transaction((tx) =>
    publicProfiles.identities(tx, 'ana', ['bia', 'closed']),
  );
  expect([...identities.keys()]).toEqual(['bia']);
  expect(identities.get('bia')).toMatchObject({ name: 'Bia', careerId: null });
});

it('shows the owner the real career', async () => {
  const { publicProfiles } = setup();
  const identities = await fakeDatabase().transaction((tx) =>
    publicProfiles.identities(tx, 'bia', ['bia']),
  );
  expect(identities.get('bia')?.careerId).toBe('eixo-perfil');
});

it('returns the raw flags', async () => {
  const { publicProfiles } = setup();
  const flags = await fakeDatabase().transaction((tx) => publicProfiles.privacyOf(tx, ['bia']));
  expect(flags.get('bia')?.showCareer).toBe(false);
});
