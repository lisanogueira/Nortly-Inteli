import { answersFor, testCareers } from '../../../test/catalog-data';
import { FakeContentRepository } from '../../../test/fakes/content-repository';
import { FakeStudyActivityRepository } from '../../../test/fakes/study-activity-repository';
import { FakeXpEventRepository } from '../../../test/fakes/xp-event-repository';
import { trailKit } from '../../../test/trail-setup';
import { StudyDays, XpLedger } from '../../progress';
import { Trails } from '../trails';
import { CompleteTaskUseCase } from './complete-task.use-case';

async function setup() {
  const kit = trailKit();
  const events = new FakeXpEventRepository();
  const activities = new FakeStudyActivityRepository();
  const ledger = new XpLedger(events);
  const studyDays = new StudyDays(activities, ledger);
  await kit.database.transaction((tx) =>
    kit.trails.enroll(tx, 'u1', 'eixo-prova', new Date('2026-10-21T15:00:00Z')),
  );
  const useCase = new CompleteTaskUseCase(
    kit.database,
    kit.clock,
    kit.trails,
    kit.content,
    kit.attempts,
    ledger,
    studyDays,
  );
  return { ...kit, events, activities, ledger, useCase };
}

it('rewards the first pass of a task', async () => {
  const { events, useCase } = await setup();
  await expect(useCase.execute('u1', 'be-t1', answersFor('be-t1', 3))).resolves.toEqual({
    passed: true,
    correctCount: 3,
    total: 3,
    passingScore: 2,
    xpEarned: 30,
    bonusXp: 0,
    streakCounted: true,
    streakDays: 1,
    newLevel: null,
    nextTaskId: 'be-t2',
    trailCompleted: false,
    alreadyCompleted: false,
  });
  expect(events.events).toMatchObject([
    { kind: 'task', sourceId: 'be-t1', xp: 30, detail: 'Tarefa · quiz 3 de 3' },
  ]);
});

it('records a failed attempt without xp and keeps the task open', async () => {
  const { attempts, events, useCase } = await setup();
  await expect(useCase.execute('u1', 'be-t1', answersFor('be-t1', 1))).resolves.toMatchObject({
    passed: false,
    xpEarned: 0,
    nextTaskId: null,
    streakCounted: false,
  });
  expect(events.events).toHaveLength(0);
  expect(attempts.attempts).toMatchObject([{ taskId: 'be-t1', correctCount: 1, passed: false }]);
});

it('does not pay a task twice', async () => {
  const { events, useCase } = await setup();
  await useCase.execute('u1', 'be-t1', answersFor('be-t1', 3));
  await expect(useCase.execute('u1', 'be-t1', answersFor('be-t1', 2))).resolves.toMatchObject({
    alreadyCompleted: true,
    xpEarned: 0,
    bonusXp: 0,
    streakCounted: false,
    passed: true,
  });
  expect(events.events).toHaveLength(1);
});

it('adds the stage bonus when the last task of the stage is passed', async () => {
  const { events, useCase } = await setup();
  await useCase.execute('u1', 'be-t1', answersFor('be-t1', 3));
  await expect(useCase.execute('u1', 'be-t2', answersFor('be-t2', 3))).resolves.toMatchObject({
    xpEarned: 40,
    bonusXp: 50,
    nextTaskId: 'be-t3',
    streakCounted: false,
  });
  expect(events.events.find((event) => event.kind === 'stage')).toMatchObject({
    sourceId: 'be-s1',
    xp: 50,
    detail: 'Etapa concluída',
  });
});

it('announces a new level when the xp crosses a threshold', async () => {
  const { ledger, database, useCase } = await setup();
  await database.transaction((tx) =>
    ledger.award(tx, 'u1', {
      kind: 'bonus',
      sourceId: 'earlier',
      title: 'Antes',
      detail: 'Antes',
      xp: 70,
      occurredAt: new Date('2026-10-20T15:00:00Z'),
    }),
  );
  await expect(useCase.execute('u1', 'be-t1', answersFor('be-t1', 3))).resolves.toMatchObject({
    newLevel: 2,
  });
});

it('refuses a locked task', async () => {
  const { events, useCase } = await setup();
  await expect(useCase.execute('u1', 'be-t3', answersFor('be-t3', 3))).rejects.toMatchObject({
    status: 409,
    code: 'task_locked',
  });
  expect(events.events).toHaveLength(0);
});

it('refuses malformed answers and never approves them', async () => {
  const { attempts, events, useCase } = await setup();
  await expect(
    useCase.execute('u1', 'be-t1', answersFor('be-t1', 3).slice(0, 2)),
  ).rejects.toMatchObject({ status: 422, code: 'invalid_answers' });
  expect(events.events).toHaveLength(0);
  expect(attempts.attempts).toHaveLength(0);
});

it('hides tasks of other careers', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1', 'cl-t1', answersFor('cl-t1', 3))).rejects.toMatchObject({
    code: 'task_not_found',
  });
});

it('completes the trail on the last task', async () => {
  const { useCase } = await setup();
  for (const id of ['be-t1', 'be-t2', 'be-t3']) {
    await useCase.execute('u1', id, answersFor(id, 3));
  }
  await expect(useCase.execute('u1', 'be-t4', answersFor('be-t4', 3))).resolves.toMatchObject({
    trailCompleted: true,
    nextTaskId: null,
    bonusXp: 50,
  });
});

it('keeps the streak count when more tasks are done the same day', async () => {
  const { useCase } = await setup();
  await useCase.execute('u1', 'be-t1', answersFor('be-t1', 3));
  await expect(useCase.execute('u1', 'be-t2', answersFor('be-t2', 3))).resolves.toMatchObject({
    streakCounted: false,
    streakDays: 1,
  });
});

it('awards xp by lineage', async () => {
  const kit = trailKit();
  const careers = testCareers.map((career) => ({
    ...career,
    stages: career.stages.map((stage) => ({
      ...stage,
      lineageId: stage.id === 'be-s1' ? 'L-stage' : stage.lineageId,
      tasks: stage.tasks.map((task) =>
        task.id === 'be-t1' || task.id === 'be-t2'
          ? { ...task, lineageId: task.id === 'be-t1' ? 'L-task' : 'L-t2' }
          : task,
      ),
    })),
  }));
  const content = new FakeContentRepository(careers);
  kit.attempts.lineages.set('be-t1', 'L-task');
  kit.attempts.lineages.set('be-t2', 'L-t2');
  const trails = new Trails(content, kit.enrollments, kit.attempts);
  const events = new FakeXpEventRepository();
  const ledger = new XpLedger(events);
  const useCase = new CompleteTaskUseCase(
    kit.database,
    kit.clock,
    trails,
    content,
    kit.attempts,
    ledger,
    new StudyDays(new FakeStudyActivityRepository(), ledger),
  );
  await kit.database.transaction((tx) => trails.enroll(tx, 'u1', 'eixo-prova', kit.clock.now()));
  await useCase.execute('u1', 'be-t1', answersFor('be-t1', 3));
  await useCase.execute('u1', 'be-t2', answersFor('be-t2', 3));
  expect(events.events.map((event) => [event.kind, event.sourceId])).toEqual([
    ['task', 'L-task'],
    ['task', 'L-t2'],
    ['stage', 'L-stage'],
  ]);
});
