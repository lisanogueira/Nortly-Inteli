import { communityKit } from '../../test/community-setup';

it('builds author views with mentor badge, ownership and privacy', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia', 'eixo-perfil', { showCareer: false });
  kit.addPerson('carla', 'Carla', 'eixo-perfil');
  await kit.verifyMentor('carla');
  const views = await kit.database.transaction((tx) =>
    kit.authors.viewsFor(tx, 'ana', ['ana', 'bia', 'carla', 'closed']),
  );
  expect(views.get('ana')).toEqual({
    id: 'ana',
    name: 'Ana',
    isMentor: false,
    isMe: true,
    careerId: 'eixo-prova',
    avatarUrl: null,
  });
  expect(views.get('bia')).toMatchObject({ name: 'Bia', careerId: null, isMentor: false });
  expect(views.get('carla')).toMatchObject({
    isMentor: true,
    careerId: 'eixo-perfil',
    isMe: false,
  });
  expect(views.has('closed')).toBe(false);
});

it('copies the avatar url from the public identity and hides it from others', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia', 'eixo-perfil', {}, 'avatars/bia/1.jpg');
  kit.addPerson('caio', 'Caio', 'eixo-perfil', { showAvatar: false }, 'avatars/caio/1.jpg');
  const views = await kit.database.transaction((tx) =>
    kit.authors.viewsFor(tx, 'ana', ['bia', 'caio']),
  );
  expect(views.get('bia')?.avatarUrl).toBe('https://files.nortly.test/avatars/bia/1.jpg');
  expect(views.get('caio')?.avatarUrl).toBeNull();
  const own = await kit.database.transaction((tx) => kit.authors.viewsFor(tx, 'caio', ['caio']));
  expect(own.get('caio')?.avatarUrl).toBe('https://files.nortly.test/avatars/caio/1.jpg');
});
