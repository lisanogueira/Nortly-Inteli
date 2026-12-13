import { testCareers } from '../../../test/catalog-data';
import type { CareerOutline } from '../../content';
import type { TaskProgress } from './task-progress';
import { buildTrailState } from './trail-state';

function careerOf(id: string): CareerOutline {
  const career = testCareers.find((candidate) => candidate.id === id);
  if (!career) throw new Error(`catalog without ${id}`);
  return career;
}

const backEnd = careerOf('eixo-prova');

function passed(...ids: string[]): Map<string, TaskProgress> {
  return new Map(ids.map((id) => [id, { passed: true, perfect: false, failedLastAttempt: false }]));
}

function statuses(progress: Map<string, TaskProgress>): string[] {
  return buildTrailState(backEnd, progress).stages.flatMap((stage) =>
    stage.tasks.map((task) => `${task.task.id}:${task.status}`),
  );
}

it('opens only the first task of a fresh trail', () => {
  const state = buildTrailState(backEnd, new Map());
  expect(statuses(new Map())).toEqual([
    'be-t1:current',
    'be-t2:locked',
    'be-t3:locked',
    'be-t4:locked',
  ]);
  expect(state.currentStage?.stage.id).toBe('be-s1');
  expect(state.nextTask?.id).toBe('be-t1');
  expect(state.completed).toBe(false);
});

it('moves to the next stage once every task of the stage is passed', () => {
  const progress = passed('be-t1', 'be-t2');
  const state = buildTrailState(backEnd, progress);
  expect(state.currentStage?.stage.id).toBe('be-s2');
  expect(state.stages[0]?.done).toBe(true);
  expect(state.stages[1]?.tasks[0]?.status).toBe('current');
  expect(state.nextTask?.id).toBe('be-t3');
});

it('keeps the failed task current and flags the failure', () => {
  const progress = new Map<string, TaskProgress>([
    ['be-t1', { passed: false, perfect: false, failedLastAttempt: true }],
  ]);
  const first = buildTrailState(backEnd, progress).stages[0]?.tasks[0];
  expect(first).toMatchObject({ status: 'current', failedLastAttempt: true });
});

it('completes the trail when everything is passed and every stage of the revision is there', () => {
  const state = buildTrailState(backEnd, passed('be-t1', 'be-t2', 'be-t3', 'be-t4'));
  expect(state).toMatchObject({ completed: true, nextTask: null });
  expect(state.currentStage?.stage.id).toBe('be-s2');
});

it('does not complete a career that still has unpublished stages', () => {
  const partial = { ...backEnd, totalStages: 3 };
  const state = buildTrailState(partial, passed('be-t1', 'be-t2', 'be-t3', 'be-t4'));
  expect(state.completed).toBe(false);
});

it('still completes after the career is unpublished', () => {
  const unpublished = { ...backEnd, published: false };
  expect(buildTrailState(unpublished, passed('be-t1', 'be-t2', 'be-t3', 'be-t4')).completed).toBe(
    true,
  );
});

it('does not complete a revision without stages', () => {
  const empty = { ...backEnd, totalStages: 0, stages: [] };
  expect(buildTrailState(empty, new Map()).completed).toBe(false);
});

it('has no current stage for a career without stages', () => {
  expect(buildTrailState(careerOf('simulado-adaptativo'), new Map())).toMatchObject({
    currentStage: null,
    nextTask: null,
    completed: false,
    stages: [],
  });
});

it('skips stages without tasks when picking the current stage', () => {
  const [first, ...rest] = backEnd.stages;
  if (!first) throw new Error('catalog without stages');
  const withEmptyStage = { ...backEnd, stages: [{ ...first, tasks: [] }, ...rest] };
  expect(buildTrailState(withEmptyStage, new Map()).currentStage?.stage.id).toBe('be-s2');
});

it('reads progress by lineage', () => {
  const renamed: CareerOutline = {
    ...backEnd,
    stages: backEnd.stages.map((stage, stageIndex) => ({
      ...stage,
      tasks: stage.tasks.map((task) =>
        stageIndex === 0 && task.id === 'be-t1' ? { ...task, id: 'new', lineageId: 'L1' } : task,
      ),
    })),
  };
  const state = buildTrailState(renamed, passed('L1'));
  expect(state.stages[0]?.tasks.map((task) => [task.task.id, task.status])).toEqual([
    ['new', 'done'],
    ['be-t2', 'current'],
  ]);
});
