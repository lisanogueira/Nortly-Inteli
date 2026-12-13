import { communityKit } from '../../test/community-setup';

const at = new Date('2026-10-21T15:00:00Z');

function setup() {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia', 'eixo-perfil');
  return kit;
}

function oneFor(kit: ReturnType<typeof setup>, viewerId: string, personId: string) {
  return kit.database.transaction((tx) => kit.personViews.one(tx, viewerId, personId, at));
}

it('builds the view with level, streak, stickers and links', async () => {
  const kit = setup();
  await kit.profileRepository.saveAbout(null, 'bia', { situation: 'studying', jobTitle: 'Dev' });
  await kit.profileRepository.saveConnection(null, 'bia', 'github', '@bia');
  kit.personStickers.add('bia', { id: 'late', unlockedAt: new Date('2026-10-20T12:00:00Z') });
  kit.personStickers.add('bia', { id: 'early', unlockedAt: new Date('2026-10-19T12:00:00Z') });
  const view = await oneFor(kit, 'ana', 'bia');
  expect(view).toMatchObject({
    id: 'bia',
    careerId: 'eixo-perfil',
    title: 'Dev',
    level: 1,
    links: [{ kind: 'github', handle: '@bia' }],
  });
  expect(view?.stickers.map((sticker) => sticker.id)).toEqual(['early', 'late']);
});

it('answers null for an unknown person and for a hidden profile', async () => {
  const kit = setup();
  await expect(oneFor(kit, 'ana', 'ghost')).resolves.toBeNull();
  kit.addPerson('bia', 'Bia', 'eixo-perfil', { showAvatar: false });
  await expect(oneFor(kit, 'ana', 'bia')).resolves.toBeNull();
});

it('applies the default privacy to the owner', async () => {
  const kit = setup();
  kit.addPerson('bia', 'Bia', 'eixo-perfil', { showJobTitle: false, showStickers: false });
  await kit.profileRepository.saveAbout(null, 'bia', { situation: 'studying', jobTitle: 'Dev' });
  kit.personStickers.add('bia', { id: 'welcome', unlockedAt: at });
  await expect(oneFor(kit, 'ana', 'bia')).resolves.toMatchObject({ title: null, stickers: [] });
  await expect(oneFor(kit, 'bia', 'bia')).resolves.toMatchObject({
    title: 'Dev',
    stickers: [{ id: 'welcome' }],
  });
});
