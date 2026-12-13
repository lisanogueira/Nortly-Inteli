import { seedCareerDocument } from '../../../test/catalog-document';
import { applyStepNames } from './step-names';

it('renames the stages in order and touches nothing else', () => {
  const document = seedCareerDocument('eixo-prova');
  const result = applyStepNames(document, ['Primeira', 'Segunda']);
  expect(result.stages.map((stage) => stage.title).slice(0, 3)).toEqual([
    'Primeira',
    'Segunda',
    document.stages[2]?.title,
  ]);
  expect(result.stages[0]).toEqual({ ...document.stages[0], title: 'Primeira' });
  expect(result.summary).toBe(document.summary);
  expect(result.stages.slice(2)).toEqual(document.stages.slice(2));
});

it('adds empty stages for extra steps without inventing tasks or questions', () => {
  const result = applyStepNames({ summary: 'R', dayToDay: ['a'], stages: [] }, ['A', 'B']);
  expect(result.stages).toEqual([
    {
      originId: null,
      title: 'A',
      description: '',
      tasks: [],
      materials: [],
      certifications: [],
      recommendation: null,
    },
    {
      originId: null,
      title: 'B',
      description: '',
      tasks: [],
      materials: [],
      certifications: [],
      recommendation: null,
    },
  ]);
});

it('does not mutate the original document', () => {
  const document = seedCareerDocument('eixo-perfil');
  const title = document.stages[0]?.title;
  applyStepNames(document, ['Outra']);
  expect(document.stages[0]?.title).toBe(title);
});

it('declares a null originId on every stage and task that lacks the key', () => {
  const { stages } = seedCareerDocument('eixo-perfil');
  const [first] = stages;
  const [firstTask] = first?.tasks ?? [];
  if (!first || !firstTask) throw new Error('seed without stage or task');
  const task = { ...firstTask, originId: undefined };
  const stage = { ...first, originId: undefined };
  const result = applyStepNames(
    { summary: 'R', dayToDay: [], stages: [{ ...stage, tasks: [task] }] },
    [],
  );
  expect(result.stages[0]?.originId).toBeNull();
  expect(result.stages[0]?.tasks[0]?.originId).toBeNull();
});

it('keeps an explicit originId untouched', () => {
  const document = seedCareerDocument('eixo-perfil');
  const [first] = document.stages;
  if (!first) throw new Error('seed without stage');
  const result = applyStepNames({ ...document, stages: [{ ...first, originId: 'stage-1' }] }, []);
  expect(result.stages[0]?.originId).toBe('stage-1');
});
