import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { carlaAgent } from '../../test/mentorship';
import { markClosed, setPrivacy } from '../../test/social';
import { onboardedAgent } from '../../test/trail';
import { mentorListSchema, personProfileSchema } from './dtos/people.dto';
import { postSchema } from './dtos/post.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function scene() {
  const carla = await carlaAgent(testApp);
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  await ana.agent.post('/stages/be-s1/recommendation/helped').send({ helped: true }).expect(200);
  await bia.agent.post('/stages/be-s1/recommendation/helped').send({ helped: true }).expect(200);
  const post = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Dúvida', tag: 'duvida' }).expect(201))
      .body,
  );
  await carla.agent
    .post(`/community/posts/${post.id}/replies`)
    .send({ text: 'Resposta' })
    .expect(201);
  return { carla, ana, bia };
}

function mentorsOf(agent: Awaited<ReturnType<typeof scene>>['ana']['agent']) {
  return agent
    .get('/community/mentors')
    .expect(200)
    .then((res) => mentorListSchema.parse(res.body));
}

it('lists the verified mentor with real numbers and links', async () => {
  const { ana } = await scene();
  const { mentors } = await mentorsOf(ana.agent);
  expect(mentors).toHaveLength(1);
  expect(mentors[0]).toMatchObject({
    name: 'Carla Menezes',
    careerId: 'eixo-prova',
    helpedCount: 2,
    answers: 1,
    trailsPublished: 0,
    recommendations: [{ title: 'Material be-s1', stage: 'Back-end · Etapa 1' }],
    links: [
      { kind: 'linkedin', handle: 'carla-menezes' },
      { kind: 'github', handle: '@carla-menezes' },
    ],
  });
});

it('applies the mentor privacy flags', async () => {
  const { carla, ana } = await scene();
  await setPrivacy(carla.agent, { showGithub: false, showLevelStreak: false });
  const { mentors } = await mentorsOf(ana.agent);
  expect(mentors[0]).toMatchObject({
    level: null,
    streakDays: null,
    links: [{ kind: 'linkedin', handle: 'carla-menezes' }],
  });
  const own = await mentorsOf(carla.agent);
  expect(own.mentors[0]).toMatchObject({
    level: 1,
    links: [{ kind: 'linkedin' }, { kind: 'github' }],
  });
});

it('gives a mentor profile to a visible mentor and a person profile to everybody else', async () => {
  const { carla, ana, bia } = await scene();
  const mentor = personProfileSchema.parse(
    (await ana.agent.get(`/community/people/${carla.user.id}`).expect(200)).body,
  );
  expect(mentor).toMatchObject({ visibility: 'mentor', mentor: { name: 'Carla Menezes' } });
  const person = personProfileSchema.parse(
    (await ana.agent.get(`/community/people/${bia.user.id}`).expect(200)).body,
  );
  expect(person).toMatchObject({
    visibility: 'person',
    person: { id: bia.user.id, name: 'Bia', careerId: 'eixo-prova' },
  });
});

it('keeps a mentor with a hidden photo in the list but makes the profile private', async () => {
  const { carla, ana } = await scene();
  await setPrivacy(carla.agent, { showAvatar: false, showCareer: false });
  const { mentors } = await mentorsOf(ana.agent);
  expect(mentors[0]).toMatchObject({ name: 'Carla Menezes', careerId: null });
  const person = personProfileSchema.parse(
    (await ana.agent.get(`/community/people/${carla.user.id}`).expect(200)).body,
  );
  expect(person).toEqual({ visibility: 'private', id: carla.user.id, name: 'Carla Menezes' });
});

it('hides a blocked mentor and answers not found for the person', async () => {
  const { carla, ana, bia } = await scene();
  await ana.agent.post('/community/blocks').send({ userId: carla.user.id }).expect(201);
  expect((await mentorsOf(ana.agent)).mentors).toEqual([]);
  const res = await ana.agent.get(`/community/people/${carla.user.id}`).expect(404);
  expect(res.body).toMatchObject({ code: 'person_not_found' });
  expect((await mentorsOf(bia.agent)).mentors).toHaveLength(1);
});

it('answers not found for a closed account and an unknown id', async () => {
  const { carla, ana } = await scene();
  await markClosed(testApp, carla.user.id);
  expect((await mentorsOf(ana.agent)).mentors).toEqual([]);
  await ana.agent.get(`/community/people/${carla.user.id}`).expect(404);
  await ana.agent.get('/community/people/ghost').expect(404);
});

it('requires a session', async () => {
  await testApp.request().get('/community/mentors').expect(401);
  await testApp.request().get('/community/people/x').expect(401);
});
