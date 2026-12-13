import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { carlaAgent } from '../../test/mentorship';
import { onboardedAgent } from '../../test/trail';
import { mentorListSchema } from '../community/dtos/people.dto';
import { DatabaseService } from '../database/database.service';
import { stageDetailsSchema } from './dtos/trail.dto';
import { RecommendationModeration } from './recommendation-moderation';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function recommendationId(): Promise<string> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.stageRecommendation.findFirstOrThrow({ select: { id: true } }))
    .then((row) => row.id);
}

function hide(id: string): Promise<boolean> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => testApp.app.get(RecommendationModeration).hide(tx, id, new Date()));
}

function restore(id: string): Promise<boolean> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => testApp.app.get(RecommendationModeration).restore(tx, id));
}

it('removes a hidden recommendation from the stage and from the mentor directory', async () => {
  await carlaAgent(testApp);
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
  const stage = async () =>
    stageDetailsSchema.parse((await ana.agent.get('/stages/be-s1').expect(200)).body);
  const directory = async () =>
    mentorListSchema.parse((await ana.agent.get('/community/mentors').expect(200)).body).mentors;
  expect((await stage()).recommendation).not.toBeNull();
  expect((await directory())[0]?.recommendations).toHaveLength(1);
  const id = await recommendationId();
  await expect(hide(id)).resolves.toBe(true);
  expect((await stage()).recommendation).toBeNull();
  expect((await directory())[0]?.recommendations).toEqual([]);
  await expect(restore(id)).resolves.toBe(true);
  expect((await stage()).recommendation).not.toBeNull();
  expect((await directory())[0]?.recommendations).toHaveLength(1);
});
