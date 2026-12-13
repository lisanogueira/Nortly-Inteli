import type { ResumeFeedback, ResumeSuggestion } from '../interfaces/resume-analyzer';
import { groundFeedback, modelFeedbackSchema, resumeFeedbackSchema } from './resume-feedback';

function suggestion(overrides: Partial<ResumeSuggestion> = {}): ResumeSuggestion {
  return {
    id: 's1',
    priority: 'high',
    title: 'Título',
    body: 'Corpo',
    quote: null,
    rewrite: null,
    ...overrides,
  };
}

function feedback(overrides: Partial<ResumeFeedback> = {}): ResumeFeedback {
  return {
    score: 70,
    verdict: 'ok',
    suggestions: [suggestion()],
    gaps: [],
    jobMatch: null,
    ...overrides,
  };
}

const stageIds = new Set(['s1', 's2']);

it('keeps a quote found in the resume ignoring accents, case and spacing', () => {
  const result = groundFeedback(
    feedback({
      suggestions: [
        suggestion({
          quote: 'automatizei relatorios mensais',
          rewrite: 'Automatizei 12 relatórios',
        }),
      ],
    }),
    { resumeText: 'Automatizei   relatórios mensais', linkedinText: null, stageIds },
  );
  expect(result.suggestions[0]).toMatchObject({
    quote: 'automatizei relatorios mensais',
    rewrite: 'Automatizei 12 relatórios',
  });
});

it('drops quote and rewrite when the quote is not in the resume or linkedin', () => {
  const result = groundFeedback(
    feedback({
      suggestions: [suggestion({ quote: 'Liderei um time de 10 pessoas', rewrite: 'Novo texto' })],
    }),
    { resumeText: 'Automatizei relatórios', linkedinText: 'Sou dev', stageIds },
  );
  expect(result.suggestions[0]).toMatchObject({
    quote: null,
    rewrite: null,
    title: 'Título',
    body: 'Corpo',
  });
});

it('drops quote and rewrite when the quote is empty or whitespace', () => {
  const result = groundFeedback(
    feedback({
      suggestions: [
        suggestion({ quote: '', rewrite: 'Novo texto' }),
        suggestion({ id: 's2', quote: '   ', rewrite: 'Outro texto' }),
      ],
    }),
    { resumeText: 'Automatizei relatórios', linkedinText: null, stageIds },
  );
  expect(result.suggestions.map(({ quote, rewrite }) => ({ quote, rewrite }))).toEqual([
    { quote: null, rewrite: null },
    { quote: null, rewrite: null },
  ]);
});

it('accepts a quote found only in the linkedin text', () => {
  const result = groundFeedback(
    feedback({ suggestions: [suggestion({ quote: 'Trabalhei com Docker', rewrite: 'Novo' })] }),
    { resumeText: 'Outro texto', linkedinText: 'Trabalhei com Docker em produção', stageIds },
  );
  expect(result.suggestions[0]?.quote).toBe('Trabalhei com Docker');
});

it('nulls a stageId outside the career', () => {
  const result = groundFeedback(
    feedback({
      gaps: [
        { skill: 'Docker', stageId: 's9' },
        { skill: 'SQL', stageId: 's2' },
      ],
    }),
    { resumeText: 'x', linkedinText: null, stageIds },
  );
  expect(result.gaps).toEqual([
    { skill: 'Docker', stageId: null },
    { skill: 'SQL', stageId: 's2' },
  ]);
});

it('rejects a feedback with more than five suggestions', () => {
  const tooMany = feedback({
    suggestions: Array.from({ length: 6 }, (_, index) => suggestion({ id: `s${index}` })),
  });
  expect(resumeFeedbackSchema.safeParse(tooMany).success).toBe(false);
});

it('rejects a score outside 0..100', () => {
  expect(resumeFeedbackSchema.safeParse(feedback({ score: 101 })).success).toBe(false);
  expect(resumeFeedbackSchema.safeParse(feedback({ score: -1 })).success).toBe(false);
});

const omitted = {
  score: 70,
  verdict: 'ok',
  suggestions: [{ id: 'a', priority: 'high', title: 't', body: 'b' }],
  gaps: [{ skill: 'sql' }],
};

it('normalizes omitted nullable fields in model output to null', () => {
  const parsed = modelFeedbackSchema.parse(omitted);
  expect(parsed.suggestions[0]).toMatchObject({ quote: null, rewrite: null });
  expect(parsed.gaps[0]).toEqual({ skill: 'sql', stageId: null });
  expect(parsed.jobMatch).toBeNull();
});

it('keeps model output as strict as the feedback schema', () => {
  expect(modelFeedbackSchema.safeParse({ ...omitted, score: 140 }).success).toBe(false);
  const urgent = [{ ...omitted.suggestions[0], priority: 'urgent' }];
  expect(modelFeedbackSchema.safeParse({ ...omitted, suggestions: urgent }).success).toBe(false);
  const six = Array.from({ length: 6 }, () => omitted.suggestions[0]);
  expect(modelFeedbackSchema.safeParse({ ...omitted, suggestions: six }).success).toBe(false);
});
