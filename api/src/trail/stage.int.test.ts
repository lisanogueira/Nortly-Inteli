import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function recommendationCases() {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.moderationCase.findMany({ where: { targetType: 'recommendation' } }));
}

it('reports a recommendation without a body and keeps the answer', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.post('/stages/be-s1/recommendation/report').expect(200);
  expect(res.body).toEqual({ ok: true });
  const cases = await recommendationCases();
  expect(cases).toHaveLength(1);
  expect(cases[0]).toMatchObject({ status: 'open', reportCount: 1 });
  expect(cases[0]?.reasons).toMatchObject({ other: 1 });
});

it('accepts a reason and groups reports of different students in one case', async () => {
  const ana = await onboardedAgent(testApp);
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  await ana.agent
    .post('/stages/be-s1/recommendation/report')
    .send({ reason: 'misinformation' })
    .expect(200);
  await ana.agent.post('/stages/be-s1/recommendation/report').send({ reason: 'spam' }).expect(200);
  await bia.agent.post('/stages/be-s1/recommendation/report').send({ reason: 'spam' }).expect(200);
  const cases = await recommendationCases();
  expect(cases).toHaveLength(1);
  expect(cases[0]).toMatchObject({ reportCount: 2 });
  expect(cases[0]?.reasons).toMatchObject({ misinformation: 1, spam: 1 });
});

it('rejects an unknown reason', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/stages/be-s1/recommendation/report').send({ reason: 'x' }).expect(422);
  await expect(recommendationCases()).resolves.toEqual([]);
});
