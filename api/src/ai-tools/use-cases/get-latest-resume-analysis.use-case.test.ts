import { aiToolsKit } from '../../../test/ai-tools-setup';
import { GetLatestResumeAnalysisUseCase } from './get-latest-resume-analysis.use-case';

function build() {
  const kit = aiToolsKit();
  kit.trail.enrollments.enrollments.set('u1', 'eixo-prova');
  return {
    ...kit,
    useCase: new GetLatestResumeAnalysisUseCase(kit.database, kit.analyses, kit.trails),
  };
}

it('returns null without an analysis', async () => {
  const { useCase } = build();
  expect(await useCase.execute('u1')).toEqual({ analysis: null });
});

const suggestions = [
  { id: 's-order', priority: 'low' as const, title: 'T', body: 'B', quote: null, rewrite: null },
];

function row(id: string, userId: string, score: number, day: number, modelId: string | null) {
  return {
    id,
    userId,
    score,
    suggestions,
    verdict: 'Veredito',
    gaps: [],
    jobMatch: null,
    atsChecks: [],
    modelId,
    careerId: 'eixo-prova',
    withJobDescription: false,
    createdAt: new Date(`2026-10-0${day}T00:00:00Z`),
  };
}

it('returns the newest analysis of the user with the previous score', async () => {
  const { useCase, analyses } = build();
  analyses.rows.push(
    row('old', 'u1', 60, 1, 'heuristic'),
    row('new', 'u1', 70, 2, 'heuristic'),
    row('other', 'u2', 80, 3, 'heuristic'),
  );
  expect(await useCase.execute('u1')).toEqual({
    analysis: {
      id: 'new',
      score: 70,
      verdict: 'Veredito',
      suggestions,
      gaps: [],
      jobMatch: null,
      atsChecks: [],
      previousScore: 60,
      withJobDescription: false,
      createdAt: '2026-10-02T00:00:00.000Z',
    },
  });
});

it('has no previous score for the first analysis', async () => {
  const { useCase, analyses } = build();
  analyses.rows.push(row('only', 'u1', 70, 2, 'heuristic'));
  expect(await useCase.execute('u1')).toMatchObject({ analysis: { previousScore: null } });
});

it('ignores legacy analyses without a model id', async () => {
  const { useCase, analyses } = build();
  analyses.rows.push(row('legacy', 'u1', 70, 2, null));
  expect(await useCase.execute('u1')).toEqual({ analysis: null });
});

it('nulls gap stage ids that are not in the current career', async () => {
  const { useCase, analyses } = build();
  analyses.rows.push({
    ...row('gaps', 'u1', 70, 2, 'heuristic'),
    gaps: [
      { skill: 'SQL', stageId: 'be-s1' },
      { skill: 'Go', stageId: 'old-stage' },
      { skill: 'Git', stageId: null },
    ],
  });
  const result = await useCase.execute('u1');
  expect(result.analysis?.gaps).toEqual([
    { skill: 'SQL', stageId: 'be-s1' },
    { skill: 'Go', stageId: null },
    { skill: 'Git', stageId: null },
  ]);
});

it('treats every stage id as stale without a trail', async () => {
  const { useCase, analyses, trail } = build();
  trail.enrollments.enrollments.clear();
  analyses.rows.push({
    ...row('gaps', 'u1', 70, 2, 'heuristic'),
    gaps: [{ skill: 'SQL', stageId: 'be-s1' }],
  });
  const result = await useCase.execute('u1');
  expect(result.analysis?.gaps).toEqual([{ skill: 'SQL', stageId: null }]);
});
