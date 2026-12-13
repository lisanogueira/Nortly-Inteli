import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { markClosed } from '../../test/social';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { planOverviewSchema } from './dtos/plan.dto';
import { RenewSubscriptionsUseCase } from './use-cases/renew-subscriptions.use-case';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const dayMs = 24 * 60 * 60 * 1000;

function renewals() {
  return testApp.app.get(RenewSubscriptionsUseCase);
}

function rows() {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.subscription.findMany({ orderBy: { startedAt: 'asc' } }));
}

async function onlyRow() {
  const [row] = await rows();
  if (!row) throw new Error('no subscription row');
  return row;
}

function backdate(subscriptionId: string, renewsAt: Date, cancel = false) {
  return testApp.app.get(DatabaseService).transaction((tx) =>
    tx.subscription.update({
      where: { id: subscriptionId },
      data: { renewsAt, ...(cancel ? { cancelAtPeriodEnd: true } : {}) },
    }),
  );
}

it('subscribes, cancels at period end and undoes the cancel', async () => {
  const { agent } = await onboardedAgent(testApp);
  const free = planOverviewSchema.parse((await agent.get('/plans').expect(200)).body);
  expect(free).toMatchObject({
    priceCents: 1990,
    refundDays: 7,
    limits: { free: 1, paid: 10 },
    subscription: { tier: 'free', status: 'none', renewsAt: null, method: null, cardLast4: null },
    usage: { resume: { used: 0, limit: 1 }, interview: { used: 0, limit: 1 } },
  });
  const paid = planOverviewSchema.parse(
    (await agent.post('/subscription').send({ method: 'card', cardLast4: '4242' }).expect(201))
      .body,
  );
  expect(paid.subscription).toMatchObject({ tier: 'paid', status: 'active', cardLast4: '4242' });
  const canceling = planOverviewSchema.parse(
    (await agent.delete('/subscription').expect(200)).body,
  );
  expect(canceling.subscription).toMatchObject({
    status: 'canceling',
    renewsAt: paid.subscription.renewsAt,
  });
  const resumed = planOverviewSchema.parse(
    (await agent.patch('/subscription').send({ cancelAtPeriodEnd: false }).expect(200)).body,
  );
  expect(resumed.subscription.status).toBe('active');
});

it('refuses the 0002 card and stays free', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.post('/subscription').send({ method: 'card', cardLast4: '0002' });
  expect(res.status).toBe(402);
  expect(res.body).toMatchObject({ code: 'payment_refused' });
  const plan = planOverviewSchema.parse((await agent.get('/plans').expect(200)).body);
  expect(plan.subscription.tier).toBe('free');
  expect(await rows()).toEqual([]);
});

it('refuses a second subscription', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/subscription').send({ method: 'pix', cardLast4: null }).expect(201);
  const res = await agent.post('/subscription').send({ method: 'pix', cardLast4: null });
  expect(res.status).toBe(409);
  expect(res.body).toMatchObject({ code: 'already_subscribed' });
});

it.each([{ method: 'card', cardLast4: '42' }, { method: 'pix' }, { method: 'card' }])(
  'rejects the payment body %j',
  async (body) => {
    const { agent } = await onboardedAgent(testApp);
    const res = await agent.post('/subscription').send(body);
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ code: 'invalid_payment' });
  },
);

it('rejects cancel and resume on the free plan', async () => {
  const { agent } = await onboardedAgent(testApp);
  const cancel = await agent.delete('/subscription');
  expect(cancel.status).toBe(409);
  expect(cancel.body).toMatchObject({ code: 'not_subscribed' });
  const resume = await agent.patch('/subscription').send({ cancelAtPeriodEnd: false });
  expect(resume.status).toBe(409);
  expect(resume.body).toMatchObject({ code: 'not_subscribed' });
});

it('rejects a patch that asks to cancel', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.patch('/subscription').send({ cancelAtPeriodEnd: true });
  expect(res.status).toBe(422);
  expect(res.body).toMatchObject({ code: 'invalid_body' });
});

it('requires a session', async () => {
  await testApp.request().get('/plans').expect(401);
});

it('uses the configured price', async () => {
  await testApp.close();
  testApp = await createTestApp({ env: { PLAN_PRICE_CENTS: '2990' } });
  await seedTestCatalog(testApp);
  const { agent } = await onboardedAgent(testApp);
  const plan = planOverviewSchema.parse((await agent.get('/plans').expect(200)).body);
  expect(plan.priceCents).toBe(2990);
});

it('renews a due subscription once', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/subscription').send({ method: 'card', cardLast4: '4242' }).expect(201);
  const subscription = await onlyRow();
  const yesterday = new Date(Date.now() - dayMs);
  await backdate(subscription.id, yesterday);
  expect(await renewals().execute(new Date())).toEqual({ renewed: 1, ended: 0 });
  expect(await renewals().execute(new Date())).toEqual({ renewed: 0, ended: 0 });
  const renewed = await onlyRow();
  expect(renewed.renewsAt.getTime()).toBeGreaterThan(Date.now());
  expect(renewed.endedAt).toBeNull();
});

it('ends a cancelled subscription that came due', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/subscription').send({ method: 'card', cardLast4: '4242' }).expect(201);
  await agent.delete('/subscription').expect(200);
  const subscription = await onlyRow();
  const yesterday = new Date(Date.now() - dayMs);
  await backdate(subscription.id, yesterday);
  expect(await renewals().execute(new Date())).toEqual({ renewed: 0, ended: 1 });
  const plan = planOverviewSchema.parse((await agent.get('/plans').expect(200)).body);
  expect(plan.subscription.status).toBe('none');
  const ended = await onlyRow();
  expect(ended.endedAt).toEqual(yesterday);
});

it('lets a lapsed cancelled subscriber subscribe again', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/subscription').send({ method: 'card', cardLast4: '4242' }).expect(201);
  await agent.delete('/subscription').expect(200);
  const subscription = await onlyRow();
  await backdate(subscription.id, new Date(Date.now() - dayMs));
  const lapsed = planOverviewSchema.parse((await agent.get('/plans').expect(200)).body);
  expect(lapsed.subscription).toMatchObject({ tier: 'free', status: 'none', renewsAt: null });
  await agent.post('/subscription').send({ method: 'pix', cardLast4: null }).expect(201);
  const all = await rows();
  expect(all).toHaveLength(2);
  expect(all[0]?.endedAt).not.toBeNull();
});

it('does not charge or renew the subscription of a closed account', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/subscription').send({ method: 'card', cardLast4: '4242' }).expect(201);
  await agent.delete('/account').send({ confirmation: 'EXCLUIR' }).expect(200);
  const subscription = await onlyRow();
  await backdate(subscription.id, new Date(Date.now() - dayMs));
  expect(await renewals().execute(new Date())).toEqual({ renewed: 0, ended: 0 });
  const closed = await onlyRow();
  expect(closed.endedAt).not.toBeNull();
});

it('skips a due subscription whose user is closed', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await agent.post('/subscription').send({ method: 'card', cardLast4: '4242' }).expect(201);
  await markClosed(testApp, user.id);
  const subscription = await onlyRow();
  await backdate(subscription.id, new Date(Date.now() - dayMs));
  expect(await renewals().execute(new Date())).toEqual({ renewed: 0, ended: 0 });
  expect((await onlyRow()).renewsAt.getTime()).toBeLessThan(Date.now());
});
