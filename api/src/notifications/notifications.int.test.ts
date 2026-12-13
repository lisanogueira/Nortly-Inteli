import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { signIn } from '../../test/session';
import { onboardedAgent } from '../../test/trail';
import { dayKey, startOfDay } from '../common/sao-paulo-time';
import { postSchema } from '../community/dtos/post.dto';
import { DatabaseService } from '../database/database.service';
import { notificationCenterSchema, notificationPreferencesSchema } from './dtos/notifications.dto';
import { Notifier } from './notifier';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function store(userId: string, dedupeKey: string): Promise<unknown> {
  return testApp.app.get(DatabaseService).transaction((tx) =>
    testApp.app.get(Notifier).notify(tx, {
      userId,
      kind: 'community',
      preference: 'communityReplies',
      title: 'Bia respondeu sua conversa',
      body: 'Oi',
      dedupeKey,
      actorId: null,
      at: new Date(),
    }),
  );
}

it('does not generate anything on read', async () => {
  const { agent } = await onboardedAgent(testApp);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const center = notificationCenterSchema.parse(
      (await agent.get('/notifications').expect(200)).body,
    );
    expect(center.items).toEqual([]);
  }
});

it('shows a stored notification and marks it as read', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await store(user.id, 'reply:1');
  const first = notificationCenterSchema.parse(
    (await agent.get('/notifications').expect(200)).body,
  );
  expect(first.items[0]).toMatchObject({ kind: 'community', read: false });
  const id = first.items[0]?.id ?? '';
  const read = notificationCenterSchema.parse(
    (await agent.post(`/notifications/${id}/read`).expect(200)).body,
  );
  expect(read.items[0]?.read).toBe(true);
  const again = notificationCenterSchema.parse(
    (await agent.get('/notifications').expect(200)).body,
  );
  expect(again.items[0]?.read).toBe(true);
});

it('hides the notifications of other users', async () => {
  const ana = await onboardedAgent(testApp);
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev' });
  await store(ana.user.id, 'reply:1');
  const center = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  const id = center.items[0]?.id ?? '';
  const res = await bia.agent.post(`/notifications/${id}/read`).expect(404);
  expect(res.body).toMatchObject({ code: 'not_found' });
});

it('serves the default preferences and persists patches', async () => {
  const { agent } = await onboardedAgent(testApp);
  const defaults = notificationPreferencesSchema.parse(
    (await agent.get('/notifications/preferences').expect(200)).body,
  );
  expect(defaults).toMatchObject({
    mentors: false,
    reminderTime: '19:30',
    streakRiskTime: '21:30',
    maxPerDay: 2,
  });
  await agent.patch('/notifications/preferences').send({ mentors: true }).expect(200);
  const saved = notificationPreferencesSchema.parse(
    (await agent.get('/notifications/preferences').expect(200)).body,
  );
  expect(saved.mentors).toBe(true);
});

it('validates the patch', async () => {
  const { agent } = await onboardedAgent(testApp);
  const badTime = await agent
    .patch('/notifications/preferences')
    .send({ reminderTime: '25:00' })
    .expect(422);
  expect(badTime.body).toMatchObject({ code: 'invalid_time' });
  const badBody = await agent
    .patch('/notifications/preferences')
    .send({ mentors: 'yes' })
    .expect(422);
  expect(badBody.body).toMatchObject({ code: 'invalid_body' });
});

it('starts the reminder time from the onboarding answer', async () => {
  await testApp
    .request()
    .post('/onboarding/register')
    .send({
      nickname: 'Bia',
      phone: '(11) 91234-5678',
      level: 'courses',
      startingPoint: 'studying',
      knowsGoal: true,
      careerId: 'eixo-prova',
      reminderTime: '07:15',
      discoveryAnswers: [],
      method: 'email',
      email: 'bia@nortly.dev',
      password: 'segredo123',
    })
    .expect(200);
  const agent = await signIn(testApp, 'bia@nortly.dev', 'segredo123');
  const preferences = notificationPreferencesSchema.parse(
    (await agent.get('/notifications/preferences').expect(200)).body,
  );
  expect(preferences.reminderTime).toBe('07:15');
});

it('requires a session', async () => {
  await testApp.request().get('/notifications').expect(401);
  await testApp.request().get('/notifications/preferences').expect(401);
});

it('keeps the push quota at two when replies arrive in parallel', async () => {
  const ana = await onboardedAgent(testApp);
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const others = [];
  for (let index = 0; index < 12; index += 1) {
    const name = `Pessoa ${index}`;
    others.push(await onboardedAgent(testApp, { email: `pessoa${index}@nortly.dev`, name }));
  }
  const post = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Um', tag: 'duvida' }).expect(201)).body,
  );
  const reply = (agent: typeof bia.agent, text: string) =>
    agent.post(`/community/posts/${post.id}/replies`).send({ text }).expect(201);
  await reply(bia.agent, 'Primeira');
  await Promise.all(others.map((other) => reply(other.agent, 'Em paralelo')));
  const start = startOfDay(dayKey(new Date()));
  const counts = await testApp.app.get(DatabaseService).transaction(async (tx) => ({
    pushed: await tx.notification.count({
      where: { userId: ana.user.id, pushedAt: { gte: start } },
    }),
    stored: await tx.notification.count({ where: { userId: ana.user.id } }),
  }));
  expect(counts).toEqual({ pushed: 2, stored: 13 });
});
