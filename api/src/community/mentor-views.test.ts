import { communityKit } from '../../test/community-setup';

const at = new Date('2026-10-21T15:00:00Z');

async function setup() {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('carla', 'Carla Menezes', 'eixo-prova');
  await kit.verifyMentor('carla');
  await kit.mentorships.setBio(null, 'carla', 'Engenheira de software');
  await kit.profileRepository.saveConnection(
    null,
    'carla',
    'linkedin',
    'linkedin.com/in/carla-menezes',
  );
  await kit.profileRepository.saveConnection(null, 'carla', 'github', '@carla-menezes');
  await kit.profileRepository.saveAbout(null, 'carla', {
    situation: 'studying',
    jobTitle: 'Engenheira de software pleno',
  });
  kit.directory.stats.set('carla', {
    helpedCount: 2,
    recommendations: [{ title: 'Curso', stage: 'Back-end · Etapa 1' }],
  });
  kit.addPerson('rafael', 'Rafael');
  await kit.database.transaction((tx) =>
    kit.ledger.award(tx, 'carla', {
      kind: 'task',
      sourceId: 't',
      title: 't',
      detail: 'd',
      xp: 120,
      occurredAt: at,
    }),
  );
  return kit;
}

function listFor(kit: Awaited<ReturnType<typeof setup>>, viewerId: string) {
  return kit.database.transaction((tx) => kit.mentorViews.list(tx, viewerId, at));
}

it('builds the public mentor card', async () => {
  const kit = await setup();
  const [mentor] = await listFor(kit, 'ana');
  expect(mentor).toEqual({
    id: 'carla',
    name: 'Carla Menezes',
    title: 'Engenheira de software pleno',
    careerId: 'eixo-prova',
    avatarUrl: null,
    bio: 'Engenheira de software',
    level: 2,
    streakDays: 0,
    links: [
      { kind: 'linkedin', handle: 'carla-menezes' },
      { kind: 'github', handle: '@carla-menezes' },
    ],
    helpedCount: 2,
    trailsPublished: 0,
    answers: 0,
    recommendations: [{ title: 'Curso', stage: 'Back-end · Etapa 1' }],
  });
});

it('hides level and streak, title, career and links according to the flags', async () => {
  const kit = await setup();
  kit.addPerson('carla', 'Carla Menezes', 'eixo-prova', {
    showLevelStreak: false,
    showJobTitle: false,
    showCareer: false,
    showGithub: false,
  });
  const [mentor] = await listFor(kit, 'ana');
  expect(mentor).toMatchObject({
    title: '',
    careerId: null,
    level: null,
    streakDays: null,
    links: [{ kind: 'linkedin', handle: 'carla-menezes' }],
  });
});

it('shows the mentor everything about themself', async () => {
  const kit = await setup();
  kit.addPerson('carla', 'Carla Menezes', 'eixo-prova', {
    showLevelStreak: false,
    showJobTitle: false,
    showCareer: false,
    showGithub: false,
  });
  const [mentor] = await listFor(kit, 'carla');
  expect(mentor).toMatchObject({
    title: 'Engenheira de software pleno',
    careerId: 'eixo-prova',
    level: 2,
    links: [{ kind: 'linkedin' }, { kind: 'github' }],
  });
});

it('keeps a mentor with a hidden profile in the list but not in the person view', async () => {
  const kit = await setup();
  kit.addPerson('carla', 'Carla Menezes', 'eixo-prova', { showAvatar: false });
  expect(await listFor(kit, 'ana')).toHaveLength(1);
  expect(
    await kit.database.transaction((tx) => kit.mentorViews.one(tx, 'ana', 'carla', at)),
  ).toBeNull();
  expect(
    await kit.database.transaction((tx) => kit.mentorViews.one(tx, 'carla', 'carla', at)),
  ).not.toBeNull();
});

it('leaves out blocked mentors and counts their answers', async () => {
  const kit = await setup();
  const post = await kit.publishPost.execute('ana', { text: 'Oi', tag: 'duvida' });
  await kit.replyToPost.execute('carla', post.id, { text: 'Resposta' });
  expect((await listFor(kit, 'ana'))[0]?.answers).toBe(1);
  await kit.blockPerson.execute('ana', { userId: 'carla' });
  expect(await listFor(kit, 'ana')).toEqual([]);
  expect(await listFor(kit, 'rafael')).toHaveLength(1);
});

it('reads profiles, xp totals and streaks once for the whole list', async () => {
  const kit = await setup();
  kit.addPerson('julia', 'Julia');
  kit.addPerson('diego', 'Diego');
  await kit.verifyMentor('rafael');
  await kit.verifyMentor('julia');
  await kit.verifyMentor('diego');
  const findMany = vi.spyOn(kit.profiles, 'findMany');
  const totalsFor = vi.spyOn(kit.ledger, 'totalsFor');
  const streaksFor = vi.spyOn(kit.studyDays, 'streaksFor');
  const find = vi.spyOn(kit.profiles, 'find');
  const totals = vi.spyOn(kit.ledger, 'totals');
  const streak = vi.spyOn(kit.studyDays, 'streak');
  const mentors = await listFor(kit, 'ana');
  expect(mentors).toHaveLength(4);
  expect(findMany).toHaveBeenCalledTimes(1);
  expect(totalsFor).toHaveBeenCalledTimes(1);
  expect(streaksFor).toHaveBeenCalledTimes(1);
  expect(find).not.toHaveBeenCalled();
  expect(totals).not.toHaveBeenCalled();
  expect(streak).not.toHaveBeenCalled();
});
