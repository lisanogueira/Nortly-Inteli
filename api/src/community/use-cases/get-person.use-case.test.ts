import { communityKit } from '../../../test/community-setup';

async function setup() {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  kit.addPerson('carla', 'Carla Menezes');
  await kit.verifyMentor('carla');
  return kit;
}

it('shows the mentor variant for a verified mentor', async () => {
  const kit = await setup();
  const person = await kit.getPerson.execute('ana', 'carla');
  expect(person).toMatchObject({ visibility: 'mentor', mentor: { id: 'carla' } });
});

it('shows the person variant for anybody else with a visible profile', async () => {
  const kit = await setup();
  await kit.profileRepository.saveAbout(null, 'bia', {
    situation: 'studying',
    jobTitle: 'Analista',
  });
  kit.personStickers.add('bia', { id: 'welcome', unlockedAt: new Date('2026-10-20T12:00:00Z') });
  const profile = await kit.getPerson.execute('ana', 'bia');
  expect(profile).toMatchObject({
    visibility: 'person',
    person: {
      id: 'bia',
      title: 'Analista',
      stickers: [{ id: 'welcome', unlockedAt: '2026-10-20T12:00:00.000Z' }],
    },
  });
});

it('shows only id and name when showAvatar is off', async () => {
  const kit = await setup();
  kit.addPerson('bia', 'Bia', 'eixo-prova', { showAvatar: false });
  await expect(kit.getPerson.execute('ana', 'bia')).resolves.toEqual({
    visibility: 'private',
    id: 'bia',
    name: 'Bia',
  });
});

it('shows the owner the full person view even with every flag off', async () => {
  const kit = await setup();
  kit.addPerson('bia', 'Bia', 'eixo-prova', {
    showCareer: false,
    showJobTitle: false,
    showLevelStreak: false,
    showStickers: false,
    showLinkedin: false,
    showGithub: false,
  });
  await kit.profileRepository.saveAbout(null, 'bia', {
    situation: 'studying',
    jobTitle: 'Analista',
  });
  const profile = await kit.getPerson.execute('bia', 'bia');
  expect(profile).toMatchObject({
    visibility: 'person',
    person: { title: 'Analista', level: 1 },
  });
});

it('shows only id and name for a mentor who hides the profile', async () => {
  const kit = await setup();
  kit.addPerson('carla', 'Carla Menezes', 'eixo-prova', { showAvatar: false });
  await expect(kit.getPerson.execute('ana', 'carla')).resolves.toEqual({
    visibility: 'private',
    id: 'carla',
    name: 'Carla Menezes',
  });
});

it('answers not found for unknown, closed or blocked people', async () => {
  const kit = await setup();
  await expect(kit.getPerson.execute('ana', 'ghost')).rejects.toMatchObject({
    code: 'person_not_found',
  });
  await kit.blockPerson.execute('ana', { userId: 'carla' });
  await expect(kit.getPerson.execute('ana', 'carla')).rejects.toMatchObject({
    code: 'person_not_found',
  });
});
