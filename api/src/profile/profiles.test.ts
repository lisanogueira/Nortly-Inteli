import { fakeDatabase } from '../../test/fakes/database';
import { profileKit } from '../../test/profile-setup';

const user = { id: 'u1', name: 'Júlia Prado' };

it('asks the provider only when the handle is missing and none was typed', async () => {
  const { profiles } = profileKit();
  const database = fakeDatabase();
  const first = await database.transaction((tx) => profiles.connect(tx, user, 'github'));
  expect(first.github).toBe('@julia-prado');
  await database.transaction((tx) => profiles.setConnection(tx, 'u1', 'github', '@outro'));
  const again = await database.transaction((tx) => profiles.connect(tx, user, 'github'));
  expect(again.github).toBe('@outro');
});

it('replaces the stored github handle when a new one is typed', async () => {
  const { profiles, profileRepository } = profileKit();
  const database = fakeDatabase();
  await database.transaction((tx) => profiles.connect(tx, user, 'github', 'primeiro'));
  const replaced = await database.transaction((tx) =>
    profiles.connect(tx, user, 'github', 'segundo'),
  );
  expect(replaced.github).toBe('@segundo');
  expect((await profileRepository.find(null, 'u1')).connections.github).toBe('@segundo');
});

it('keeps an existing linkedin connection untouched', async () => {
  const { profiles } = profileKit();
  const database = fakeDatabase();
  await database.transaction((tx) =>
    profiles.setConnection(tx, 'u1', 'linkedin', 'linkedin.com/in/antigo'),
  );
  const again = await database.transaction((tx) => profiles.connect(tx, user, 'linkedin'));
  expect(again.linkedin).toBe('linkedin.com/in/antigo');
});

it('turns the github display flag on again after a replacement', async () => {
  const { profiles, profileRepository } = profileKit();
  const database = fakeDatabase();
  await database.transaction((tx) => profiles.connect(tx, user, 'github', 'primeiro'));
  await profileRepository.savePrivacy(null, 'u1', { showGithub: false });
  await database.transaction((tx) => profiles.connect(tx, user, 'github', 'segundo'));
  expect((await profileRepository.find(null, 'u1')).privacy.showGithub).toBe(true);
});

it('shows the provider again when it is reconnected after a disconnect', async () => {
  const { profiles, profileRepository } = profileKit();
  const database = fakeDatabase();
  await database.transaction((tx) => profiles.connect(tx, user, 'github'));
  await profileRepository.saveConnection(null, 'u1', 'github', null);
  expect((await profileRepository.find(null, 'u1')).privacy.showGithub).toBe(false);
  await database.transaction((tx) => profiles.connect(tx, user, 'github'));
  const record = await profileRepository.find(null, 'u1');
  expect(record.connections.github).toBe('@julia-prado');
  expect(record.privacy.showGithub).toBe(true);
});

it('starts with a public profile, out of the ranking and with no connections', async () => {
  const { profiles } = profileKit();
  const record = await fakeDatabase().transaction((tx) => profiles.find(tx, 'u1'));
  const { showRanking, ...shown } = record.privacy;
  expect(showRanking).toBe(false);
  expect(Object.values(shown).every(Boolean)).toBe(true);
  expect(record.connections).toEqual({ linkedin: null, github: null });
});

it('refuses to connect with 503 connections_unavailable when the provider is unavailable', async () => {
  const { profiles } = profileKit({ NODE_ENV: 'production' });
  const database = fakeDatabase();
  await expect(
    database.transaction((tx) => profiles.connect(tx, user, 'linkedin')),
  ).rejects.toMatchObject({ status: 503, code: 'connections_unavailable' });
});
