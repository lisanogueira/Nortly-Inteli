import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { publishSecondRevision } from '../../test/catalog-revisions';
import { carlaAgent } from '../../test/mentorship';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { mentorListSchema } from './dtos/people.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function mentors(agent: Awaited<ReturnType<typeof onboardedAgent>>['agent']) {
  const res = await agent.get('/community/mentors').expect(200);
  return mentorListSchema.parse(res.body).mentors;
}

it('counts the recommendations of the current revision only', async () => {
  await carlaAgent(testApp);
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
  expect((await mentors(ana.agent))[0]?.recommendations).toEqual([
    { title: 'Material be-s1', stage: 'Back-end · Etapa 1' },
  ]);
  await publishSecondRevision(testApp);
  const listed = await mentors(ana.agent);
  expect(listed).toHaveLength(1);
  expect(listed[0]?.recommendations).toEqual([
    { title: 'Material revisão 2', stage: 'Back-end · Etapa 1' },
  ]);
  const stored = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.stageRecommendation.count());
  expect(stored).toBe(2);
});

it('keeps the recommendations of a career whose newer revision is not current yet', async () => {
  await carlaAgent(testApp);
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
  await publishSecondRevision(testApp, { makeCurrent: false });
  expect((await mentors(ana.agent))[0]?.recommendations).toEqual([
    { title: 'Material be-s1', stage: 'Back-end · Etapa 1' },
  ]);
});
