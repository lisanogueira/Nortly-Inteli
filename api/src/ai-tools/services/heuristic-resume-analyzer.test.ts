import type { ResumeInput } from '../interfaces/resume-analyzer';
import { HeuristicResumeAnalyzer } from './heuristic-resume-analyzer';

const analyzer = new HeuristicResumeAnalyzer();

const career: ResumeInput['career'] = {
  careerId: 'backend',
  name: 'Back-end',
  summary: '',
  dayToDay: [],
  stages: [],
};

function input(fields: Pick<ResumeInput, 'resumeText' | 'linkedinText' | 'github'>): ResumeInput {
  return { ...fields, career, jobDescription: null };
}

function ids(suggestions: { id: string }[]): string[] {
  return suggestions.map((suggestion) => suggestion.id);
}

it('scores a complete resume with numbers and github', async () => {
  const result = await analyzer.analyze(
    input({
      resumeText: 'Experiência: 2 anos. Projetos com 30% menos erros. Formação. Habilidades.',
      linkedinText: null,
      github: 'ana',
    }),
  );
  expect(result.score).toBe(92);
  expect(ids(result.suggestions)).toEqual(['s-order']);
  expect(result.suggestions[0]).toMatchObject({ priority: 'low', title: 'Ordem das seções' });
});

it('asks for keywords and numbers when the resume has neither', async () => {
  const result = await analyzer.analyze(
    input({
      resumeText: 'Sou uma pessoa dedicada e curiosa sempre',
      linkedinText: null,
      github: null,
    }),
  );
  expect(result.score).toBe(50);
  expect(ids(result.suggestions)).toEqual(['s-keywords', 's-numbers', 's-order']);
  expect(result.suggestions.map((suggestion) => suggestion.priority)).toEqual([
    'high',
    'medium',
    'low',
  ]);
});

it('counts the linkedin text and caps the score at 95', async () => {
  const result = await analyzer.analyze(
    input({
      resumeText: 'Experiencia 1 2 3. Projetos.',
      linkedinText: 'Formacao e habilidades',
      github: 'ana',
    }),
  );
  expect(result.score).toBe(95);
});

it('gives the same output for the same input', async () => {
  const same = input({
    resumeText: 'Projetos e formação, 3 anos',
    linkedinText: 'oi',
    github: null,
  });
  expect(await analyzer.analyze(same)).toEqual(await analyzer.analyze(same));
});

it('reports the heuristic model id', async () => {
  expect(analyzer.modelId).toBe('heuristic');
  const result = await analyzer.analyze(
    input({ resumeText: 'Projetos', linkedinText: null, github: null }),
  );
  expect(result).toMatchObject({
    verdict: 'Análise de desenvolvimento (heurística).',
    gaps: [],
    jobMatch: null,
  });
  expect(result.suggestions.every((s) => s.quote === null && s.rewrite === null)).toBe(true);
});
