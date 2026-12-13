import { testCareers } from '../../../test/catalog-data';
import type { TaskProgress } from './task-progress';
import { buildTrailState } from './trail-state';
import { trailView } from './trail-view';

const backEnd = testCareers[0];
const done: TaskProgress = { passed: true, perfect: false, failedLastAttempt: false };

if (!backEnd) throw new Error('catalog without back-end');

it('matches the GET /trail body', () => {
  const view = trailView(backEnd, buildTrailState(backEnd, new Map()), 50);
  expect(view).toMatchObject({
    career: { id: 'eixo-prova', name: 'Back-end' },
    stage: { id: 'be-s1', index: 1, total: 2, tasksDone: 0, tasksTotal: 2 },
    nextStage: { index: 2, bonusXp: 50 },
  });
  expect(view.tasks.map((task) => task.status)).toEqual(['current', 'locked']);
  expect(view.tasks[0]).toEqual({
    id: 'be-t1',
    title: 'Tarefa be-t1',
    xp: 30,
    minutes: 6,
    status: 'current',
    failedLastAttempt: false,
  });
});

it('shows the last stage without a next one', () => {
  const state = buildTrailState(
    backEnd,
    new Map([
      ['be-t1', done],
      ['be-t2', done],
    ]),
  );
  const view = trailView(backEnd, state, 50);
  expect(view.stage).toMatchObject({ id: 'be-s2', index: 2 });
  expect(view.nextStage).toBeNull();
});

it('is empty for a career without stages', () => {
  const empty = { ...backEnd, stages: [] };
  expect(trailView(empty, buildTrailState(empty, new Map()), 50)).toMatchObject({
    stage: null,
    nextStage: null,
    tasks: [],
  });
});
