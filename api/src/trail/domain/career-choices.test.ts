import { testCareers } from '../../../test/catalog-data';
import { careerChoices } from './career-choices';
import type { TaskProgress } from './task-progress';

const done: TaskProgress = { passed: true, perfect: false, failedLastAttempt: false };

it('lists published careers with a current revision in order', () => {
  const choices = careerChoices(testCareers, 'eixo-prova', new Map());
  expect(choices.map((choice) => choice.id)).toEqual(['eixo-prova', 'eixo-perfil']);
  expect(choices[0]).toEqual({
    id: 'eixo-prova',
    name: 'Back-end',
    summary: 'Resumo back-end',
    totalStages: 2,
    completedStages: 0,
    active: true,
  });
  expect(choices[1]).toMatchObject({ id: 'eixo-perfil', active: false });
});

it('keeps the active career even when unpublished', () => {
  const unpublished = testCareers.map((career) =>
    career.id === 'eixo-prova' ? { ...career, published: false } : career,
  );
  expect(careerChoices(unpublished, 'eixo-prova', new Map()).map((choice) => choice.id)).toEqual([
    'eixo-prova',
    'eixo-perfil',
  ]);
  expect(careerChoices(unpublished, 'eixo-perfil', new Map()).map((choice) => choice.id)).toEqual([
    'eixo-perfil',
  ]);
});

it('counts completed stages by lineage', () => {
  const progress = new Map([
    ['be-t1', done],
    ['be-t2', done],
    ['be-t3', done],
    ['cl-t1', done],
  ]);
  const choices = careerChoices(testCareers, 'eixo-perfil', progress);
  expect(choices.map((choice) => [choice.id, choice.completedStages])).toEqual([
    ['eixo-prova', 1],
    ['eixo-perfil', 1],
  ]);
});
