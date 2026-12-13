import { createTestApp, type TestApp } from '../../test/app';
import { jpegDataUrl } from '../../test/avatar';
import { insertSubscription } from '../../test/billing';
import { seedTestCatalog } from '../../test/catalog';
import { answersFor } from '../../test/catalog-data';
import { insertRoom, minutesAgo } from '../../test/rooms';
import { createUser, signIn } from '../../test/session';
import { setPrivacy } from '../../test/social';
import { onboardedAgent } from '../../test/trail';
import { grantXp } from '../../test/xp';
import { postSchema } from '../community/dtos/post.dto';
import { notificationCenterSchema } from '../notifications/dtos/notifications.dto';
import { avatarSchema } from '../profile/dtos/profile.dto';
import { shellSummarySchema } from './dtos/summary.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

it('summarizes a new onboarded user', async () => {
  const { agent } = await onboardedAgent(testApp);
  const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(summary).toMatchObject({
    career: { id: 'eixo-prova' },
    xp: { total: 0, level: 1 },
    nextTask: { id: 'be-t1', xp: 30 },
    studyRoom: null,
    plan: { tier: 'free', aiMonthlyLimit: 1 },
    unreadNotifications: 0,
  });
});

it('reflects a completed task in xp, streak and next task', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent
    .post('/tasks/be-t1/complete')
    .send({ answers: answersFor('be-t1', 3) })
    .expect(200);
  const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(summary).toMatchObject({
    xp: { total: 30, weekly: 30 },
    nextTask: { id: 'be-t2' },
    streak: { current: 1, atRisk: false },
    ranking: { me: { position: 1, xp: 30 } },
  });
});

it('asks for onboarding without enrollment and requires a session', async () => {
  await createUser(testApp, { email: 'novo@nortly.dev' });
  const agent = await signIn(testApp, 'novo@nortly.dev');
  const res = await agent.get('/me/summary').expect(409);
  expect(res.body).toMatchObject({ code: 'onboarding_required' });
  await testApp.request().get('/me/summary').expect(401);
});

it('leaves out of the ranking top whoever turned showRanking off', async () => {
  const rival = await createUser(testApp, { name: 'Rival' });
  await grantXp(testApp, rival.id, 500, new Date());
  const { agent } = await onboardedAgent(testApp, { email: 'eu@nortly.dev' });
  const before = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(before.ranking.top.map((entry) => entry.nickname)).toContain('Rival');
  await setPrivacy(await signIn(testApp, rival.email), { showRanking: false });
  const after = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(after.ranking.top.map((entry) => entry.nickname)).not.toContain('Rival');
});

it('points to a live study room', async () => {
  const creator = await onboardedAgent(testApp, { email: 'criador@nortly.dev' });
  const { agent } = await onboardedAgent(testApp);
  const id = await insertRoom(testApp, { creatorId: creator.user.id, startsAt: minutesAgo(15) });
  const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(summary.studyRoom).toMatchObject({ id, participants: 0 });
});

it('counts unread notifications until they are read', async () => {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const post = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201)).body,
  );
  await bia.agent.post(`/community/posts/${post.id}/replies`).send({ text: 'Olá' }).expect(201);
  const unread = shellSummarySchema.parse((await ana.agent.get('/me/summary').expect(200)).body);
  expect(unread.unreadNotifications).toBe(1);
  const center = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  await ana.agent.post(`/notifications/${center.items[0]?.id ?? ''}/read`).expect(200);
  const read = shellSummarySchema.parse((await ana.agent.get('/me/summary').expect(200)).body);
  expect(read.unreadNotifications).toBe(0);
});

it('serves the own avatar and the paid plan limit', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const before = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(before.user.avatarUrl).toBeNull();
  const photo = avatarSchema.parse(
    (await agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  );
  await insertSubscription(testApp, user.id);
  const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(summary.user.avatarUrl).toBe(photo.avatarUrl);
  expect(summary.plan).toEqual({ tier: 'paid', aiMonthlyLimit: 10 });
});
