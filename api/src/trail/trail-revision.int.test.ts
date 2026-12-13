import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { answersFor } from '../../test/catalog-data';
import { publishSecondRevision } from '../../test/catalog-revisions';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { progressOverviewSchema } from '../progress/dtos/progress.dto';
import { trailCompletionSchema, trailSchema } from './dtos/trail.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function complete(agent: Awaited<ReturnType<typeof onboardedAgent>>['agent'], id: string) {
  await agent
    .post(`/tasks/${id}/complete`)
    .send({ answers: answersFor(id, 3) })
    .expect(200);
}

it('follows the current revision after a newer one is published', async () => {
  const { agent } = await onboardedAgent(testApp);
  await complete(agent, 'be-t1');
  const before = progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
  const second = await publishSecondRevision(testApp);
  const trail = trailSchema.parse((await agent.get('/trail').expect(200)).body);
  expect(trail).toMatchObject({
    career: { id: 'eixo-prova' },
    stage: { id: second.stageId, tasksDone: 0, tasksTotal: 1 },
  });
  expect(trail.tasks.map((task) => task.id)).toEqual([second.taskId]);
  await agent.get('/tasks/be-t2').expect(404);
  await agent.get('/stages/be-s1').expect(404);
  await agent.get(`/tasks/${second.taskId}`).expect(200);
  const after = progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
  expect(after).toEqual(before);
});

it('keeps attempts and xp rows untouched when a revision is published', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await complete(agent, 'be-t1');
  const snapshot = () =>
    testApp.app.get(DatabaseService).transaction(async (tx) => ({
      attempts: await tx.taskAttempt.findMany({ where: { userId: user.id } }),
      xp: await tx.xpEvent.findMany({ where: { userId: user.id } }),
      activities: await tx.studyActivity.findMany({ where: { userId: user.id } }),
    }));
  const before = await snapshot();
  expect(before.attempts).toHaveLength(1);
  await publishSecondRevision(testApp);
  expect(await snapshot()).toEqual(before);
});

it('lets the student finish the trail after the career is unpublished', async () => {
  const { agent } = await onboardedAgent(testApp);
  for (const id of ['be-t1', 'be-t2', 'be-t3', 'be-t4']) await complete(agent, id);
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.career.update({ where: { id: 'eixo-prova' }, data: { published: false } }),
    );
  const completion = trailCompletionSchema.parse(
    (await agent.get('/trail/completion').expect(200)).body,
  );
  expect(completion).toMatchObject({ career: { id: 'eixo-prova' }, stagesCount: 2, tasksCount: 4 });
});
