import type { CareerDraftDocument, DraftStage, DraftTask } from './career-document';
import { originIssues, type OriginLineage } from './origin-lineage';

const base: OriginLineage = {
  stages: new Map([['s1', 'L-s1']]),
  tasks: new Map([['t1', 'L-t1']]),
};

function task(originId?: string | null): DraftTask {
  return {
    ...(originId === undefined ? {} : { originId }),
    title: 'Tarefa',
    topic: 'Tópico',
    headline: 'Resumo',
    xp: 10,
    minutes: 5,
    readingMinutes: 2,
    reading: [],
    mentorId: null,
    questions: [],
  };
}

function stage(originId: string | null | undefined, tasks: DraftTask[]): DraftStage {
  return {
    ...(originId === undefined ? {} : { originId }),
    title: 'Etapa',
    description: 'Descrição',
    tasks,
    materials: [],
    certifications: [],
    recommendation: null,
  };
}

function document(stages: DraftStage[]): CareerDraftDocument {
  return { summary: '', dayToDay: [], stages };
}

it('accepts any document when the career has no revision', () => {
  expect(originIssues(document([stage(undefined, [task()])]), null)).toEqual([]);
});

it('requires the originId key on every stage and task', () => {
  const issues = originIssues(document([stage('s1', [task('t1'), task()])]), base);
  expect(issues).toEqual([
    {
      path: ['stages', 0, 'tasks', 1, 'originId'],
      code: 'origin_required',
      message: expect.any(String) as unknown,
    },
  ]);
  expect(originIssues(document([stage(undefined, [])]), base)[0]).toMatchObject({
    path: ['stages', 0, 'originId'],
    code: 'origin_required',
  });
});

it('accepts null as a new item', () => {
  expect(originIssues(document([stage(null, [task(null)])]), base)).toEqual([]);
});

it('rejects an originId outside the base', () => {
  const unknown = originIssues(document([stage('s1', [task('tX')])]), base);
  expect(unknown.map((issue) => issue.code)).toEqual(['origin_not_found']);
  const crossed = originIssues(document([stage('t1', [task('s1')])]), base);
  expect(crossed.map((issue) => [issue.path, issue.code])).toEqual([
    [['stages', 0, 'originId'], 'origin_not_found'],
    [['stages', 0, 'tasks', 0, 'originId'], 'origin_not_found'],
  ]);
});

it('rejects a repeated originId on the second occurrence', () => {
  const issues = originIssues(document([stage('s1', [task('t1'), task('t1')])]), base);
  expect(issues.map((issue) => [issue.path, issue.code])).toEqual([
    [['stages', 0, 'tasks', 1, 'originId'], 'origin_duplicated'],
  ]);
  const stages = originIssues(document([stage('s1', []), stage('s1', [])]), base);
  expect(stages.map((issue) => [issue.path, issue.code])).toEqual([
    [['stages', 1, 'originId'], 'origin_duplicated'],
  ]);
});
