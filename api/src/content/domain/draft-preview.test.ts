import { seedCareerDocument } from '../../../test/catalog-document';
import { draftPreview } from './draft-preview';

it('numbers stages, tasks and questions from 1', () => {
  const preview = draftPreview(seedCareerDocument('eixo-prova'));
  expect(preview.stages.map((stage) => stage.number)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(preview.stages[0]?.tasks.map((task) => task.number)).toEqual([1, 2]);
  expect(preview.stages[0]?.tasks[0]?.questions.map((question) => question.number)).toEqual([
    1, 2, 3,
  ]);
});

it('never exposes which option is correct', () => {
  const preview = draftPreview(seedCareerDocument('eixo-perfil'));
  expect(JSON.stringify(preview)).not.toContain('correct');
  const question = preview.stages[0]?.tasks[0]?.questions[0];
  expect(question?.options.every((option) => Object.keys(option).join() === 'label')).toBe(true);
  expect(question?.explanation).not.toBe('');
});

it('keeps texts, xp, resources and recommendation', () => {
  const document = seedCareerDocument('eixo-prova');
  const preview = draftPreview(document);
  expect(preview.summary).toBe(document.summary);
  expect(preview.stages[0]?.tasks[1]).toMatchObject({
    title: document.stages[0]?.tasks[1]?.title,
    xp: document.stages[0]?.tasks[1]?.xp,
    mentorId: document.stages[0]?.tasks[1]?.mentorId,
  });
  expect(preview.stages[0]?.materials).toEqual(document.stages[0]?.materials);
  expect(preview.stages[0]?.recommendation).toEqual(document.stages[0]?.recommendation);
});

it('previews an empty document', () => {
  expect(draftPreview({ summary: '', dayToDay: [], stages: [] })).toEqual({
    summary: '',
    dayToDay: [],
    stages: [],
  });
});
