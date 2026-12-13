import { createTestApp, type TestApp } from '../../test/app';
import { createUser, signIn } from '../../test/session';
import { progressOverviewSchema } from './dtos/progress.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

async function newAgent() {
  const user = await createUser(testApp, { email: 'bia@nortly.dev' });
  return { user, agent: await signIn(testApp, 'bia@nortly.dev') };
}

it('shows an empty overview for a new user', async () => {
  const { agent } = await newAgent();
  const res = await agent.get('/progress').expect(200);
  const overview = progressOverviewSchema.parse(res.body);
  expect(overview).toMatchObject({
    xp: { total: 0, level: 1 },
    streak: { current: 0, record: 0, countedToday: false },
    history: [],
  });
  expect(overview.activity).toEqual(Array.from({ length: 42 }, () => 0));
});

it('counts the day once and records the timer in the history', async () => {
  const { agent } = await newAgent();
  const first = await agent.post('/timer/complete').send({ activeSeconds: 900 }).expect(200);
  expect(first.body).toEqual({ streakCounted: true, streakDays: 1, bonusXp: 0 });
  const second = await agent.post('/timer/complete').send({ activeSeconds: 900 }).expect(200);
  expect(second.body).toMatchObject({ streakCounted: false, streakDays: 1 });
  const overview = progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
  expect(overview.history[0]).toMatchObject({ kind: 'timer', xp: 0 });
  expect(overview.xp.total).toBe(0);
  expect(overview.activity.at(-1)).toBe(2);
  expect(overview.streak).toEqual({ current: 1, record: 1, countedToday: true });
});

it('rejects a malformed timer body', async () => {
  const { agent } = await newAgent();
  const res = await agent.post('/timer/complete').send({ activeSeconds: '900' }).expect(422);
  expect(res.body).toMatchObject({ code: 'invalid_body' });
});

it('rejects a timer under fifteen minutes', async () => {
  const { agent } = await newAgent();
  const res = await agent.post('/timer/complete').send({ activeSeconds: 600 }).expect(422);
  expect(res.body).toMatchObject({ code: 'timer_incomplete' });
});

it('requires a session', async () => {
  await testApp.request().get('/progress').expect(401);
  await testApp.request().post('/timer/complete').send({ activeSeconds: 900 }).expect(401);
});
