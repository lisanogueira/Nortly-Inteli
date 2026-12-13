import { seedCareerDocument, seedRevisionSource } from '../../../test/catalog-document';
import { publishIssues } from './publishable';
import { revisionToDraft, type RevisionSource } from './revision-to-draft';

it.each(['eixo-prova', 'eixo-perfil', 'eixo-projeto'])(
  'turns the %s revision into the seed document',
  (id) => {
    expect(revisionToDraft(seedRevisionSource(id))).toEqual(seedCareerDocument(id));
  },
);

it('gives a publishable document for a publishable revision', () => {
  expect(publishIssues(revisionToDraft(seedRevisionSource('eixo-prova')))).toEqual([]);
});

it('keeps the id of every stage and task as originId', () => {
  const source = seedRevisionSource('eixo-prova');
  const document = revisionToDraft(source);
  expect(document.stages.map((stage) => stage.originId)).toEqual(
    source.stages.map((stage) => stage.id),
  );
  expect(document.stages.flatMap((stage) => stage.tasks.map((task) => task.originId))).toEqual(
    source.stages.flatMap((stage) => stage.tasks.map((task) => task.id)),
  );
});

it('marks only the option that matches correctOptionId, whatever its position', () => {
  const source = seedRevisionSource('eixo-prova');
  const question = source.stages[0]?.tasks[0]?.questions[0];
  if (!question) throw new Error('seed without question');
  question.correctOptionId = question.options[2]?.id ?? '';
  const options = revisionToDraft(source).stages[0]?.tasks[0]?.questions[0]?.options;
  expect(options?.map((option) => option.correct)).toEqual([false, false, true, false, false]);
});

it('keeps null recommendation, null mentor and partner links', () => {
  const source: RevisionSource = {
    summary: 'Resumo',
    dayToDay: ['A'],
    stages: [
      {
        id: 's1',
        title: 'Etapa',
        description: 'Descrição',
        tasks: [],
        materials: [
          {
            title: 'Material',
            kind: 'article',
            durationMinutes: 5,
            source: 'Fonte',
            price: 'paid',
            affiliate: true,
            url: 'https://exemplo.com',
            partnerId: 'partner-1',
          },
        ],
        certifications: [],
        recommendation: null,
      },
    ],
  };
  const stage = revisionToDraft(source).stages[0];
  expect(stage?.recommendation).toBeNull();
  expect(stage?.materials[0]).toMatchObject({ partnerId: 'partner-1', affiliate: true });
});

it('does not share arrays with the source', () => {
  const source = seedRevisionSource('eixo-perfil');
  const document = revisionToDraft(source);
  document.dayToDay.push('novo');
  document.stages[0]?.tasks[0]?.reading.push('novo');
  expect(source.dayToDay).not.toContain('novo');
  expect(source.stages[0]?.tasks[0]?.reading).not.toContain('novo');
});
