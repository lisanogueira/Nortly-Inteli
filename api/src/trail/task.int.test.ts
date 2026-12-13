import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { answersFor } from '../../test/catalog-data';
import { onboardedAgent } from '../../test/trail';
import { progressOverviewSchema } from '../progress/dtos/progress.dto';
import { answerCheckSchema, quizResultSchema, taskDetailSchema } from './dtos/task.dto';
import { trailCompletionSchema, trailSchema } from './dtos/trail.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

it('never exposes the answer key when opening a task', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.get('/tasks/be-t1').expect(200);
  expect(taskDetailSchema.parse(res.body)).toMatchObject({
    id: 'be-t1',
    position: 1,
    careerName: 'Back-end',
    status: 'current',
    passingScore: 2,
  });
  expect(JSON.stringify(res.body)).not.toMatch(/correctOptionId|explanation/);
});

it('refuses to open or check a locked task', async () => {
  const { agent } = await onboardedAgent(testApp);
  expect((await agent.get('/tasks/be-t2').expect(409)).body).toMatchObject({
    code: 'task_locked',
  });
  const check = await agent
    .post('/tasks/be-t2/answers')
    .send({ questionId: 'be-t2-q1', optionId: 'be-t2-q1-o2' })
    .expect(409);
  expect(check.body).toMatchObject({ code: 'task_locked' });
  expect(JSON.stringify(check.body)).not.toContain('explanation');
});

it('checks a single answer without changing progress', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent
    .post('/tasks/be-t1/answers')
    .send({ questionId: 'be-t1-q1', optionId: 'be-t1-q1-o1' })
    .expect(200);
  expect(answerCheckSchema.parse(res.body)).toMatchObject({
    correct: false,
    correctOptionId: 'be-t1-q1-o2',
  });
  const overview = progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
  expect(overview.xp.total).toBe(0);
});

it('rejects an unknown question and a malformed body', async () => {
  const { agent } = await onboardedAgent(testApp);
  const unknown = await agent
    .post('/tasks/be-t1/answers')
    .send({ questionId: 'be-t1-q9', optionId: 'be-t1-q9-o1' })
    .expect(422);
  expect(unknown.body).toMatchObject({ code: 'question_not_found' });
  const bad = await agent.post('/tasks/be-t1/answers').send({ questionId: 1 }).expect(422);
  expect(bad.body).toMatchObject({ code: 'invalid_body' });
});

it('hides tasks of another career', async () => {
  const { agent } = await onboardedAgent(testApp);
  expect((await agent.get('/tasks/cl-t1').expect(404)).body).toMatchObject({
    code: 'task_not_found',
  });
  await agent
    .post('/tasks/cl-t1/complete')
    .send({ answers: answersFor('cl-t1', 3) })
    .expect(404);
});

it('awards xp once when the same task is completed twice in parallel', async () => {
  const { agent } = await onboardedAgent(testApp);
  const body = { answers: answersFor('be-t1', 3) };
  const responses = await Promise.all([
    agent.post('/tasks/be-t1/complete').send(body),
    agent.post('/tasks/be-t1/complete').send(body),
  ]);
  expect(responses.map((response) => response.status)).toEqual([200, 200]);
  const results = responses.map((response) => quizResultSchema.parse(response.body));
  expect(results.map((result) => result.xpEarned).sort()).toEqual([0, 30]);
  expect(results.map((result) => result.alreadyCompleted).sort()).toEqual([false, true]);
  const overview = progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
  expect(overview.xp.total).toBe(30);
});

it('awards the stage bonus once when the last tasks are completed in parallel', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent
    .post('/tasks/be-t1/complete')
    .send({ answers: answersFor('be-t1', 3) })
    .expect(200);
  const body = { answers: answersFor('be-t2', 3) };
  const responses = await Promise.all([
    agent.post('/tasks/be-t2/complete').send(body),
    agent.post('/tasks/be-t2/complete').send(body),
  ]);
  expect(responses.map((response) => response.status)).toEqual([200, 200]);
  const results = responses.map((response) => quizResultSchema.parse(response.body));
  expect(results.map((result) => result.bonusXp).sort()).toEqual([0, 50]);
  const overview = progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
  expect(overview.xp.total).toBe(30 + 40 + 50);
});

it('rejects malformed answers with 422 and never approves them', async () => {
  const { agent } = await onboardedAgent(testApp);
  const [first, second] = answersFor('be-t1', 3);
  if (!first || !second) throw new Error('fixture');
  const bodies = [
    { answers: [first, second] },
    { answers: [first, first, second] },
    { answers: [{ questionId: 'be-t2-q1', optionId: 'be-t2-q1-o2' }, first, second] },
    { answers: [{ questionId: 'be-t1-q1', optionId: 'be-t1-q2-o2' }, second, first] },
  ];
  for (const body of bodies) {
    const res = await agent.post('/tasks/be-t1/complete').send(body).expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_answers' });
  }
  const trail = trailSchema.parse((await agent.get('/trail').expect(200)).body);
  expect(trail.tasks[0]).toMatchObject({ status: 'current', failedLastAttempt: false });
});

it('rejects an oversized answers list as an invalid body', async () => {
  const { agent } = await onboardedAgent(testApp);
  const answers = Array.from({ length: 21 }, () => ({ questionId: 'a', optionId: 'b' }));
  const res = await agent.post('/tasks/be-t1/complete').send({ answers }).expect(422);
  expect(res.body).toMatchObject({ code: 'invalid_body' });
});

it('advances the trail, pays the stage bonus and finishes the career', async () => {
  const { agent } = await onboardedAgent(testApp);
  const first = quizResultSchema.parse(
    (
      await agent
        .post('/tasks/be-t1/complete')
        .send({ answers: answersFor('be-t1', 3) })
        .expect(200)
    ).body,
  );
  expect(first).toMatchObject({ passed: true, xpEarned: 30, nextTaskId: 'be-t2', bonusXp: 0 });
  let trail = trailSchema.parse((await agent.get('/trail').expect(200)).body);
  expect(trail.tasks.map((task) => task.status)).toEqual(['done', 'current']);

  const second = quizResultSchema.parse(
    (
      await agent
        .post('/tasks/be-t2/complete')
        .send({ answers: answersFor('be-t2', 2) })
        .expect(200)
    ).body,
  );
  expect(second).toMatchObject({ bonusXp: 50, nextTaskId: 'be-t3' });
  trail = trailSchema.parse((await agent.get('/trail').expect(200)).body);
  expect(trail.stage).toMatchObject({ id: 'be-s2', index: 2 });

  await agent
    .post('/tasks/be-t3/complete')
    .send({ answers: answersFor('be-t3', 3) })
    .expect(200);
  const last = quizResultSchema.parse(
    (
      await agent
        .post('/tasks/be-t4/complete')
        .send({ answers: answersFor('be-t4', 3) })
        .expect(200)
    ).body,
  );
  expect(last).toMatchObject({ trailCompleted: true, nextTaskId: null });
  const completion = trailCompletionSchema.parse(
    (await agent.get('/trail/completion').expect(200)).body,
  );
  expect(completion).toEqual({
    career: { id: 'eixo-prova', name: 'Back-end' },
    stagesCount: 2,
    tasksCount: 4,
  });
});

it('marks a failed attempt on the trail', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent
    .post('/tasks/be-t1/complete')
    .send({ answers: answersFor('be-t1', 1) })
    .expect(200);
  expect(quizResultSchema.parse(res.body)).toMatchObject({ passed: false, xpEarned: 0 });
  const trail = trailSchema.parse((await agent.get('/trail').expect(200)).body);
  expect(trail.tasks[0]).toMatchObject({ status: 'current', failedLastAttempt: true });
});
