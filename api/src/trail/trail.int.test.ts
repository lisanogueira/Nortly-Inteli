import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { createUser, signIn } from '../../test/session';
import { onboardedAgent } from '../../test/trail';
import { stageDetailsSchema, trailSchema } from './dtos/trail.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

it('starts a fresh trail on the first task', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.get('/trail').expect(200);
  const trail = trailSchema.parse(res.body);
  expect(trail).toMatchObject({
    career: { id: 'eixo-prova', name: 'Back-end' },
    stage: { id: 'be-s1', index: 1, total: 2, tasksDone: 0, tasksTotal: 2 },
    nextStage: { index: 2, bonusXp: 50 },
  });
  expect(trail.tasks.map((task) => task.status)).toEqual(['current', 'locked']);
});

it('asks for onboarding when there is no enrollment', async () => {
  await createUser(testApp, { email: 'x@nortly.dev' });
  const agent = await signIn(testApp, 'x@nortly.dev');
  for (const path of ['/trail', '/trail/completion', '/stages/be-s1']) {
    const res = await agent.get(path).expect(409);
    expect(res.body).toMatchObject({ code: 'onboarding_required' });
  }
});

it('requires a session', async () => {
  await testApp.request().get('/trail').expect(401);
  await testApp.request().get('/stages/be-s1').expect(401);
});

it('refuses the completion screen before the trail is finished', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.get('/trail/completion').expect(409);
  expect(res.body).toMatchObject({ code: 'trail_not_completed' });
});

it('hides stages of another career', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.get('/stages/cl-s1').expect(404);
  expect(res.body).toMatchObject({ code: 'stage_not_found' });
});

it('shows a later stage locked and without a recommendation', async () => {
  const { agent } = await onboardedAgent(testApp);
  const stage = stageDetailsSchema.parse((await agent.get('/stages/be-s2').expect(200)).body);
  expect(stage.tasks.every((task) => task.status === 'locked')).toBe(true);
  expect(stage.recommendation).toBeNull();
});

it('describes the current stage with its resources', async () => {
  const { agent } = await onboardedAgent(testApp);
  const stage = stageDetailsSchema.parse((await agent.get('/stages/be-s1').expect(200)).body);
  expect(stage).toMatchObject({
    careerName: 'Back-end',
    tasksDone: 0,
    tasksTotal: 2,
    xpSoFar: 0,
    recommendation: { mentorName: 'Carla Menezes', helpedCount: 0 },
  });
  expect(stage.materials).toHaveLength(1);
  expect(stage.certifications).toHaveLength(1);
});

it('counts helpful marks per user and undoes them', async () => {
  const first = await onboardedAgent(testApp, { email: 'um@nortly.dev' });
  const second = await onboardedAgent(testApp, { email: 'dois@nortly.dev' });
  await first.agent.post('/stages/be-s1/recommendation/helped').send({ helped: true }).expect(200);
  await second.agent.post('/stages/be-s1/recommendation/helped').send({ helped: true }).expect(200);
  const both = stageDetailsSchema.parse((await first.agent.get('/stages/be-s1').expect(200)).body);
  expect(both.recommendation).toMatchObject({ helpedCount: 2, helpedByMe: true });
  await second.agent
    .post('/stages/be-s1/recommendation/helped')
    .send({ helped: false })
    .expect(200);
  const one = stageDetailsSchema.parse((await first.agent.get('/stages/be-s1').expect(200)).body);
  expect(one.recommendation).toMatchObject({ helpedCount: 1, helpedByMe: true });
});

it('shows a report only to the person who reported', async () => {
  const first = await onboardedAgent(testApp, { email: 'um@nortly.dev' });
  const second = await onboardedAgent(testApp, { email: 'dois@nortly.dev' });
  const ok = await first.agent.post('/stages/be-s1/recommendation/report').expect(200);
  expect(ok.body).toEqual({ ok: true });
  const mine = stageDetailsSchema.parse((await first.agent.get('/stages/be-s1').expect(200)).body);
  const theirs = stageDetailsSchema.parse(
    (await second.agent.get('/stages/be-s1').expect(200)).body,
  );
  expect(mine.recommendation?.reported).toBe(true);
  expect(theirs.recommendation?.reported).toBe(false);
});

it('rejects feedback on a stage without recommendation or with a bad body', async () => {
  const { agent } = await onboardedAgent(testApp);
  const none = await agent
    .post('/stages/be-s2/recommendation/helped')
    .send({ helped: true })
    .expect(404);
  expect(none.body).toMatchObject({ code: 'recommendation_not_found' });
  const missing = await agent.post('/stages/cl-s1/recommendation/report').expect(404);
  expect(missing.body).toMatchObject({ code: 'stage_not_found' });
  const bad = await agent
    .post('/stages/be-s1/recommendation/helped')
    .send({ helped: 'yes' })
    .expect(422);
  expect(bad.body).toMatchObject({ code: 'invalid_body' });
});
