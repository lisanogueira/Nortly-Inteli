import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { DatabaseService } from './database.service';
import { seedCatalog } from './seed-content';

let db: TestDatabase;
let database: DatabaseService;

beforeAll(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
});

afterAll(async () => {
  await database.end();
  await db.drop();
});

function counts() {
  return database.transaction(async (tx) => ({
    users: await tx.user.count(),
    careers: await tx.career.count(),
    stages: await tx.stage.count(),
    tasks: await tx.task.count(),
    questions: await tx.question.count(),
    discovery: await tx.discoveryQuestion.count(),
    interviews: await tx.interviewQuestion.count(),
    recommendations: await tx.stageRecommendation.count(),
    mentoredTasks: await tx.task.count({ where: { mentorId: { not: null } } }),
  }));
}

it('loads the catalog without users, mentors or recommendations', async () => {
  await database.transaction((tx) => seedCatalog(tx));
  const result = await counts();
  expect(result.careers).toBe(4);
  expect(result.stages).toBeGreaterThan(0);
  expect(result.tasks).toBeGreaterThan(0);
  expect(result.questions).toBe(result.tasks * 3);
  expect(result.discovery).toBeGreaterThan(0);
  expect(result.interviews).toBeGreaterThan(0);
  expect(result.users).toBe(0);
  expect(result.recommendations).toBe(0);
  expect(result.mentoredTasks).toBe(0);
});

it('can run again without duplicating or failing', async () => {
  const before = await counts();
  await database.transaction((tx) => seedCatalog(tx));
  expect(await counts()).toEqual(before);
});
