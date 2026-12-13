import { seedCareerDocument } from '../../../test/catalog-document';
import type { CareerDraftDocument } from './career-document';
import { materializeDocument, type MaterializedRows } from './materialize';
import { noOrigins, type OriginLineage } from './origin-lineage';
import { revisionToDraft, type RevisionSource } from './revision-to-draft';

function counter() {
  let next = 0;
  return () => `id-${(next += 1)}`;
}

function sourceFrom(document: CareerDraftDocument, rows: MaterializedRows): RevisionSource {
  return {
    summary: document.summary,
    dayToDay: document.dayToDay,
    stages: rows.stages.map((stage) => ({
      id: stage.id,
      title: stage.title,
      description: stage.description,
      tasks: rows.tasks
        .filter((task) => task.stageId === stage.id)
        .map((task) => ({
          id: task.id,
          title: task.title,
          topic: task.topic,
          headline: task.headline,
          xp: task.xp,
          minutes: task.minutes,
          readingMinutes: task.readingMinutes,
          reading: task.reading,
          mentorId: task.mentorId,
          questions: rows.questions
            .filter((question) => question.taskId === task.id)
            .map((question) => ({
              id: question.id,
              prompt: question.prompt,
              explanation: question.explanation,
              correctOptionId: question.correctOptionId,
              options: rows.options
                .filter((option) => option.questionId === question.id)
                .map((option) => ({ id: option.id, label: option.label })),
            })),
        })),
      materials: rows.materials
        .filter((material) => material.stageId === stage.id)

        .map((material) => ({
          title: material.title,
          kind: material.kind,
          durationMinutes: material.durationMinutes,
          source: material.source,
          price: material.price,
          affiliate: material.affiliate,
          url: material.url,
          partnerId: material.partnerId,
        })),
      certifications: rows.certifications
        .filter((certification) => certification.stageId === stage.id)
        .map((certification) => ({
          name: certification.name,
          issuer: certification.issuer,
          price: certification.price,
          url: certification.url,
        })),
      recommendation:
        rows.recommendations
          .filter((recommendation) => recommendation.stageId === stage.id)
          .map(({ mentorId, materialTitle, quote }) => ({ mentorId, materialTitle, quote }))[0] ??
        null,
    })),
  };
}

function withoutOrigins(document: CareerDraftDocument): unknown {
  return JSON.parse(
    JSON.stringify(document, (key, value: unknown) => (key === 'originId' ? undefined : value)),
  );
}

it.each(['eixo-prova', 'eixo-perfil', 'eixo-projeto'])(
  'round-trips the %s document through rows',
  (id) => {
    const document = seedCareerDocument(id);
    const rows = materializeDocument(document, id, 'rev-new', counter(), noOrigins);
    expect(withoutOrigins(revisionToDraft(sourceFrom(document, rows)))).toEqual(
      withoutOrigins(document),
    );
  },
);

it('gives every row a new unique id and links it to the new revision', () => {
  const document = seedCareerDocument('eixo-prova');
  const rows = materializeDocument(document, 'eixo-prova', 'rev-new', counter(), noOrigins);
  const ids = [
    ...rows.stages,
    ...rows.tasks,
    ...rows.questions,
    ...rows.options,
    ...rows.materials,
    ...rows.certifications,
    ...rows.recommendations,
  ].map((row) => row.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(rows.stages.every((stage) => stage.revisionId === 'rev-new')).toBe(true);
  expect(rows.stages.map((stage) => stage.index)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(rows.stages.map((stage) => stage.id)).not.toContain('aritmetica-e-logica');
});

it('points correctOptionId at the option marked correct', () => {
  const document = seedCareerDocument('eixo-prova');
  const rows = materializeDocument(document, 'eixo-prova', 'rev-new', counter(), noOrigins);
  for (const question of rows.questions) {
    const own = rows.options.filter((option) => option.questionId === question.id);
    const chosen = own.find((option) => option.id === question.correctOptionId);
    expect(chosen).toBeDefined();
  }
});

it('numbers tasks, questions and options from 1 in document order', () => {
  const document = seedCareerDocument('eixo-perfil');
  const rows = materializeDocument(document, 'eixo-perfil', 'rev-new', counter(), noOrigins);
  const first = rows.stages[0];
  expect(
    rows.tasks.filter((task) => task.stageId === first?.id).map((task) => task.position),
  ).toEqual(document.stages[0]?.tasks.map((_, index) => index + 1));
  expect(rows.options.slice(0, 3).map((option) => option.position)).toEqual([1, 2, 3]);
});

const base: OriginLineage = {
  stages: new Map([['aritmetica-e-logica', 'L-stage']]),
  tasks: new Map([['t1', 'L-t1']]),
};

function documentWithOrigins(stageOrigin: string | null, taskOrigin: string | null) {
  const document = seedCareerDocument('eixo-prova');
  const [stage] = document.stages;
  const [task] = stage?.tasks ?? [];
  if (!stage || !task) throw new Error('seed without stage or task');
  stage.originId = stageOrigin;
  task.originId = taskOrigin;
  return document;
}

it('inherits the lineage of the origin', () => {
  const rows = materializeDocument(
    documentWithOrigins('aritmetica-e-logica', 't1'),
    'eixo-prova',
    'rev-new',
    counter(),
    base,
  );
  expect(rows.stages[0]).toMatchObject({ lineageId: 'L-stage' });
  expect(rows.stages[0]?.id).not.toBe('L-stage');
  expect(rows.tasks[0]).toMatchObject({ lineageId: 'L-t1' });
  expect(rows.tasks[0]?.id).not.toBe('L-t1');
});

it('starts a new lineage for null or unknown origins', () => {
  const rows = materializeDocument(
    documentWithOrigins(null, 'unknown'),
    'eixo-prova',
    'rev-new',
    counter(),
    base,
  );
  expect(rows.stages[0]?.lineageId).toBe(rows.stages[0]?.id);
  expect(rows.tasks[0]?.lineageId).toBe(rows.tasks[0]?.id);
});
