import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { answersFor } from '../../test/catalog-data';
import { publishRevisionWith, type RevisionSpec } from '../../test/catalog-revisions';
import { onboardedAgent } from '../../test/trail';
import { albumSchema } from '../album/dtos/album.dto';
import { DatabaseService } from '../database/database.service';
import { progressOverviewSchema } from '../progress/dtos/progress.dto';
import { quizResultSchema } from './dtos/task.dto';
import { stageDetailsSchema, trailSchema } from './dtos/trail.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

type Agent = Awaited<ReturnType<typeof onboardedAgent>>['agent'];

async function complete(agent: Agent, id: string) {
  const res = await agent
    .post(`/tasks/${id}/complete`)
    .send({ answers: answersFor(id, 3) })
    .expect(200);
  return quizResultSchema.parse(res.body);
}

async function completeAll(agent: Agent, ids: string[]) {
  for (const id of ids) await complete(agent, id);
}

async function totalXp(agent: Agent): Promise<number> {
  return progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body).xp.total;
}

async function trailOf(agent: Agent) {
  return trailSchema.parse((await agent.get('/trail').expect(200)).body);
}

function publish(spec: Omit<RevisionSpec, 'careerId' | 'number'>): Promise<void> {
  return publishRevisionWith(testApp.app.get(DatabaseService), {
    careerId: 'eixo-prova',
    number: 2,
    ...spec,
  });
}

function eventCount(userId: string, kind: 'task' | 'stage'): Promise<number> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.xpEvent.count({ where: { userId, kind } }));
}

it('merges progress into a new revision', async () => {
  const { agent } = await onboardedAgent(testApp);
  await completeAll(agent, ['be-t1', 'be-t2']);
  const xpBefore = await totalXp(agent);
  await publish({
    stages: [
      {
        id: 'r2-s1',
        lineageId: 'be-s1',
        tasks: [
          { id: 'r2-t1', lineageId: 'be-t1', xp: 30 },
          { id: 'r2-new', lineageId: 'r2-new', xp: 25 },
        ],
      },
      {
        id: 'r2-s2',
        lineageId: 'be-s2',
        tasks: [
          { id: 'r2-t3', lineageId: 'be-t3', xp: 50 },
          { id: 'r2-t4', lineageId: 'be-t4', xp: 60 },
        ],
      },
    ],
  });
  const trail = await trailOf(agent);
  expect(trail.stage).toMatchObject({ id: 'r2-s1', tasksDone: 1, tasksTotal: 2 });
  expect(trail.tasks.map((task) => [task.id, task.status])).toEqual([
    ['r2-t1', 'done'],
    ['r2-new', 'current'],
  ]);
  expect(await totalXp(agent)).toBe(xpBefore);
  const again = await complete(agent, 'r2-t1');
  expect(again).toMatchObject({ alreadyCompleted: true, xpEarned: 0 });
  const fresh = await complete(agent, 'r2-new');
  expect(fresh).toMatchObject({ xpEarned: 25, bonusXp: 0, alreadyCompleted: false });
  expect(await totalXp(agent)).toBe(xpBefore + 25);
});

it('keeps a task done when it moves to another stage', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await completeAll(agent, ['be-t1', 'be-t2']);
  await publish({
    stages: [
      {
        id: 'r2-s1',
        lineageId: 'be-s1',
        tasks: [
          { id: 'r2-t1', lineageId: 'be-t1', xp: 30 },
          { id: 'r2-extra', lineageId: 'r2-extra', xp: 20 },
        ],
      },
      {
        id: 'r2-s2',
        lineageId: 'be-s2',
        tasks: [
          { id: 'r2-t2', lineageId: 'be-t2', xp: 40 },
          { id: 'r2-t3', lineageId: 'be-t3', xp: 50 },
        ],
      },
    ],
  });
  const trail = await trailOf(agent);
  expect(trail.stage).toMatchObject({ id: 'r2-s1', tasksDone: 1, tasksTotal: 2 });
  const stageTwo = stageDetailsSchema.parse((await agent.get('/stages/r2-s2').expect(200)).body);
  expect(stageTwo.tasks.map((task) => [task.id, task.status])).toEqual([
    ['r2-t2', 'done'],
    ['r2-t3', 'locked'],
  ]);
  const closing = await complete(agent, 'r2-extra');
  expect(closing).toMatchObject({ xpEarned: 20, bonusXp: 0 });
  expect(await eventCount(user.id, 'stage')).toBe(1);
});

it('rejects completing a superseded task', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await publish({
    stages: [
      { id: 'r2-s1', lineageId: 'be-s1', tasks: [{ id: 'r2-t1', lineageId: 'be-t1', xp: 30 }] },
    ],
  });
  const attempts = () =>
    testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.taskAttempt.count({ where: { userId: user.id } }));
  const before = await attempts();
  const res = await agent
    .post('/tasks/be-t1/complete')
    .send({ answers: answersFor('be-t1', 3) })
    .expect(404);
  expect(res.body).toMatchObject({ code: 'task_not_found' });
  expect(await attempts()).toBe(before);
});

it('reopens a finished trail and keeps the trail sticker', async () => {
  const { agent } = await onboardedAgent(testApp);
  await completeAll(agent, ['be-t1', 'be-t2', 'be-t3', 'be-t4']);
  const unlocked = async () =>
    albumSchema
      .parse((await agent.get('/album').expect(200)).body)
      .stickers.filter((sticker) => sticker.unlocked)
      .map((sticker) => sticker.id);
  expect(await unlocked()).toContain('trail-complete');
  await agent.get('/trail/completion').expect(200);
  await publish({
    stages: [
      {
        id: 'r2-s1',
        lineageId: 'be-s1',
        tasks: [
          { id: 'r2-t1', lineageId: 'be-t1', xp: 30 },
          { id: 'r2-t2', lineageId: 'be-t2', xp: 40 },
        ],
      },
      {
        id: 'r2-s2',
        lineageId: 'be-s2',
        tasks: [
          { id: 'r2-t3', lineageId: 'be-t3', xp: 50 },
          { id: 'r2-t4', lineageId: 'be-t4', xp: 60 },
          { id: 'r2-t5', lineageId: 'r2-t5', xp: 70 },
        ],
      },
    ],
  });
  const res = await agent.get('/trail/completion').expect(409);
  expect(res.body).toMatchObject({ code: 'trail_not_completed' });
  expect(await unlocked()).toContain('trail-complete');
});

it('keeps the xp of a removed task', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await complete(agent, 'be-t1');
  const xpBefore = await totalXp(agent);
  await publish({
    stages: [
      {
        id: 'r2-s1',
        lineageId: 'be-s1',
        tasks: [
          { id: 'r2-t2', lineageId: 'be-t2', xp: 40 },
          { id: 'r2-t3', lineageId: 'be-t3', xp: 50 },
        ],
      },
    ],
  });
  expect(await totalXp(agent)).toBe(xpBefore);
  const trail = await trailOf(agent);
  expect(trail.tasks.map((task) => task.id)).toEqual(['r2-t2', 'r2-t3']);
  expect(await eventCount(user.id, 'task')).toBe(1);
});
