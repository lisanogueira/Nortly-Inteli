import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { createUser, signIn } from '../../test/session';
import { markClosed, setPrivacy } from '../../test/social';
import { onboardedAgent } from '../../test/trail';
import { grantXp } from '../../test/xp';
import { previousWeekRange } from '../common/sao-paulo-time';
import { weeklyRankingSchema } from './dtos/ranking.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function rival(name: string, xp: number, at = new Date()) {
  const user = await createUser(testApp, { name });
  await grantXp(testApp, user.id, xp, at);
  return user;
}

it('ranks the week from the xp history and marks only the caller', async () => {
  await rival('Ada', 300);
  await rival('Bia', 200);
  await rival('Caio', 50);
  const { agent, user } = await onboardedAgent(testApp, { email: 'eu@nortly.dev' });
  await grantXp(testApp, user.id, 100, new Date());
  const ranking = weeklyRankingSchema.parse((await agent.get('/ranking/weekly').expect(200)).body);
  expect(ranking.top.map((entry) => entry.xp)).toEqual([300, 200, 100, 50]);
  expect(ranking.top.map((entry) => entry.isMe)).toEqual([false, false, true, false]);
  expect(ranking.me).toMatchObject({ position: 3, xp: 100 });
  expect(ranking.target).toEqual({ position: 2, xpNeeded: 101 });
  expect(ranking.resetsInDays).toBeGreaterThanOrEqual(1);
  expect(ranking.resetsInDays).toBeLessThanOrEqual(7);
  expect(ranking.nextTaskXp).toBe(30);
});

it('shows only the xp earned last week for week=last', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await grantXp(testApp, user.id, 40, new Date());
  await grantXp(testApp, user.id, 70, previousWeekRange(new Date()).start);
  const ranking = weeklyRankingSchema.parse(
    (await agent.get('/ranking/weekly?week=last').expect(200)).body,
  );
  expect(ranking.me.xp).toBe(70);
  const current = weeklyRankingSchema.parse((await agent.get('/ranking/weekly').expect(200)).body);
  expect(current.me.xp).toBe(40);
});

it('leaves admins out of the board', async () => {
  const admin = await createUser(testApp, { name: 'Chefe', role: 'admin' });
  await grantXp(testApp, admin.id, 999, new Date());
  const { agent } = await onboardedAgent(testApp);
  const ranking = weeklyRankingSchema.parse((await agent.get('/ranking/weekly').expect(200)).body);
  expect(ranking.top.map((entry) => entry.nickname)).not.toContain('Chefe');
  expect(ranking.me).toMatchObject({ position: 1, xp: 0 });
});

it('rejects an unknown week', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.get('/ranking/weekly?week=next').expect(422);
  expect(res.body).toMatchObject({ code: 'invalid_query' });
});

it('works for a user without enrollment and requires a session', async () => {
  await createUser(testApp, { email: 'sem@nortly.dev' });
  const agent = await signIn(testApp, 'sem@nortly.dev');
  const ranking = weeklyRankingSchema.parse((await agent.get('/ranking/weekly').expect(200)).body);
  expect(ranking.nextTaskXp).toBeNull();
  await testApp.request().get('/ranking/weekly').expect(401);
});

it('drops opted-out and closed people from the board but keeps names visible', async () => {
  const ada = await rival('Ada', 300);
  const bia = await rival('Bia', 200);
  const caio = await rival('Caio', 50);
  const { agent, user } = await onboardedAgent(testApp, { email: 'eu@nortly.dev' });
  await grantXp(testApp, user.id, 100, new Date());
  const biaAgent = await signIn(testApp, bia.email);
  await setPrivacy(biaAgent, { showRanking: false });
  const adaAgent = await signIn(testApp, ada.email);
  await setPrivacy(adaAgent, { showAvatar: false });
  const hidden = weeklyRankingSchema.parse((await agent.get('/ranking/weekly').expect(200)).body);
  expect(hidden.top.map((entry) => entry.xp)).toEqual([300, 100, 50]);
  expect(hidden.top[0]).toMatchObject({ nickname: 'Ada', position: 1 });
  expect(hidden.me.position).toBe(2);
  const own = weeklyRankingSchema.parse((await biaAgent.get('/ranking/weekly').expect(200)).body);
  expect(own.me).toMatchObject({ xp: 200, isMe: true });
  await markClosed(testApp, caio.id);
  const afterClose = weeklyRankingSchema.parse(
    (await agent.get('/ranking/weekly').expect(200)).body,
  );
  expect(afterClose.top.map((entry) => entry.xp)).toEqual([300, 100]);
});
