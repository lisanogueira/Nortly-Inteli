import type supertest from 'supertest';
import { createTestApp, type TestApp } from '../../test/app';
import { insertSubscription } from '../../test/billing';
import { seedTestCatalog } from '../../test/catalog';
import { onboardedAgent } from '../../test/trail';
import { userResponseSchema } from '../auth/dtos/auth.dto';
import { profileOverviewSchema } from '../profile/dtos/profile.dto';
import { shellSummarySchema } from '../shell/dtos/summary.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function plansSeenBy(agent: supertest.Agent) {
  const me = userResponseSchema.parse((await agent.get('/auth/me').expect(200)).body);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  return { me: me.user.plan, profile: profile.plan, summary: summary.plan };
}

it('reports the free plan without a subscription', async () => {
  const { agent } = await onboardedAgent(testApp);
  expect(await plansSeenBy(agent)).toEqual({
    me: 'free',
    profile: 'free',
    summary: { tier: 'free', aiMonthlyLimit: 1 },
  });
});

it('reports the paid plan for an active subscription', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await insertSubscription(testApp, user.id);
  expect(await plansSeenBy(agent)).toEqual({
    me: 'paid',
    profile: 'paid',
    summary: { tier: 'paid', aiMonthlyLimit: 10 },
  });
});

it('falls back to free once a cancelled subscription passed its renewal', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const startedAt = new Date(Date.now() - 40 * 86_400_000);
  await insertSubscription(testApp, user.id, {
    startedAt,
    renewsAt: new Date(Date.now() - 60_000),
    cancelAtPeriodEnd: true,
  });
  expect(await plansSeenBy(agent)).toEqual({
    me: 'free',
    profile: 'free',
    summary: { tier: 'free', aiMonthlyLimit: 1 },
  });
});

it('ignores ended subscriptions', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await insertSubscription(testApp, user.id, { endedAt: new Date(Date.now() - 60_000) });
  expect((await plansSeenBy(agent)).me).toBe('free');
});
