import { aiToolsKit } from '../../../test/ai-tools-setup';
import { AiUnavailableError } from '../../common/app-error';
import { productRules } from '../../config/product-rules';
import type { ResumeUpload } from '../resume-upload';
import { AnalyzeResumeUseCase } from './analyze-resume.use-case';

const resumeText = 'Experiencia: 3 anos. Projetos: API com 40% menos latencia. Formacao.';

function upload(overrides: Partial<ResumeUpload> = {}): ResumeUpload {
  return {
    file: Buffer.from(resumeText, 'latin1'),
    text: null,
    github: null,
    linkedinFile: null,
    linkedinText: null,
    jobDescription: null,
    ...overrides,
  };
}

function build() {
  const kit = aiToolsKit();
  const useCase = new AnalyzeResumeUseCase(
    kit.database,
    kit.flags,
    kit.planUsage,
    kit.trails,
    kit.extractor,
    kit.analyzer,
    kit.analyses,
    kit.clock,
    kit.inFlight,
  );
  kit.trail.enrollments.enrollments.set('u1', 'eixo-prova');
  return { ...kit, useCase };
}

it('saves the analysis and one resume usage', async () => {
  const { useCase, analyses, usages, clock } = build();
  const view = await useCase.execute('u1', upload({ github: 'github.com/ana' }));
  expect(view).toMatchObject({ score: 84, createdAt: clock.now().toISOString() });
  expect(view.suggestions.map((suggestion) => suggestion.id)).toEqual(['s1']);
  expect(analyses.rows).toEqual([
    {
      id: view.id,
      userId: 'u1',
      score: 84,
      suggestions: view.suggestions,
      verdict: view.verdict,
      gaps: [],
      jobMatch: null,
      atsChecks: view.atsChecks,
      modelId: 'heuristic',
      careerId: 'eixo-prova',
      withJobDescription: false,
      createdAt: clock.now(),
    },
  ]);
  expect(usages.rows).toMatchObject([{ userId: 'u1', tool: 'resume', occurredAt: clock.now() }]);
});

it('analyzes the pasted text and the linkedin pdf', async () => {
  const { useCase, extractor } = build();
  const linkedinFile = Buffer.from('linkedin');
  extractor.texts.set('linkedin', 'Habilidades');
  const view = await useCase.execute(
    'u1',
    upload({ file: null, text: resumeText, linkedinFile, linkedinText: 'ignored' }),
  );
  expect(view.score).toBe(92);
  expect(extractor.extracted).toEqual([linkedinFile]);
});

it('refuses an unreadable pdf without consuming', async () => {
  const { useCase, extractor, usages, analyses } = build();
  extractor.texts.set(resumeText, null);
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    status: 422,
    code: 'resume_unreadable',
  });
  expect(usages.rows).toEqual([]);
  expect(analyses.rows).toEqual([]);
});

it('refuses an unreadable linkedin pdf', async () => {
  const { useCase, extractor } = build();
  extractor.texts.set('broken', null);
  await expect(
    useCase.execute('u1', upload({ linkedinFile: Buffer.from('broken') })),
  ).rejects.toMatchObject({ code: 'resume_unreadable' });
});

it('refuses a resume text shorter than the minimum', async () => {
  const { useCase } = build();
  await expect(
    useCase.execute('u1', upload({ file: null, text: `  ${'a'.repeat(39)}  ` })),
  ).rejects.toMatchObject({ status: 422, code: 'resume_unreadable' });
  await expect(useCase.execute('u1', upload({ file: null }))).rejects.toMatchObject({
    code: 'resume_unreadable',
  });
});

it('refuses an invalid github handle', async () => {
  const { useCase, usages } = build();
  await expect(useCase.execute('u1', upload({ github: 'not a user!' }))).rejects.toMatchObject({
    status: 422,
    code: 'invalid_body',
  });
  expect(usages.rows).toEqual([]);
});

it('fails fast without extracting when the limit is reached', async () => {
  const { useCase, usages, extractor, clock } = build();
  usages.rows.push({ id: 'x', userId: 'u1', tool: 'resume', occurredAt: clock.now() });
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    status: 403,
    code: 'ai_limit_reached',
  });
  expect(extractor.extracted).toEqual([]);
});

it('saves nothing when another analysis takes the last use first', async () => {
  const { useCase, usages, analyses, clock } = build();
  vi.spyOn(usages, 'lockQuota').mockImplementation(() => {
    usages.rows.push({ id: 'rival', userId: 'u1', tool: 'resume', occurredAt: clock.now() });
    return Promise.resolve();
  });
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    code: 'ai_limit_reached',
  });
  expect(analyses.rows).toEqual([]);
  expect(usages.rows.map((row) => row.id)).toEqual(['rival']);
});

it('refuses a new analysis while the flag is off, before any usage', async () => {
  const { useCase, flagRepository, analyses, usages } = build();
  flagRepository.disable('resume_analysis');
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    status: 403,
    code: 'feature_disabled',
    details: { feature: 'resume_analysis' },
  });
  expect(analyses.rows).toEqual([]);
  expect(usages.rows).toEqual([]);
});

it('sends the career context and stage progress to the analyzer', async () => {
  const { useCase, analyzer } = build();
  const spy = vi.spyOn(analyzer, 'analyze');
  await useCase.execute('u1', upload());
  const career = spy.mock.calls[0]?.[0].career;
  expect(career).toMatchObject({ careerId: 'eixo-prova', name: 'Back-end' });
  expect(career?.stages.map((stage) => stage.id)).toEqual(['be-s1', 'be-s2']);
  expect(career?.stages.map((stage) => stage.done)).toEqual([false, false]);
});

it('passes the job description and saves withJobDescription', async () => {
  const { useCase, analyzer, analyses } = build();
  const spy = vi.spyOn(analyzer, 'analyze');
  const view = await useCase.execute('u1', upload({ jobDescription: 'Vaga Node.js' }));
  expect(spy.mock.calls[0]?.[0].jobDescription).toBe('Vaga Node.js');
  expect(view.withJobDescription).toBe(true);
  expect(analyses.rows[0]?.withJobDescription).toBe(true);
});

it('saves model id and career id', async () => {
  const { useCase, analyses } = build();
  await useCase.execute('u1', upload());
  expect(analyses.rows[0]).toMatchObject({ modelId: 'heuristic', careerId: 'eixo-prova' });
});

it('returns the previous comparable score', async () => {
  const { useCase, analyses, clock } = build();
  const earlier = new Date(clock.now().getTime() - 86_400_000);
  const base = {
    userId: 'u1',
    suggestions: [],
    verdict: null,
    gaps: [],
    jobMatch: null,
    atsChecks: [],
    modelId: 'heuristic',
    careerId: 'eixo-prova',
    createdAt: earlier,
  };
  analyses.rows.push(
    { ...base, id: 'prev', score: 60, withJobDescription: false },
    { ...base, id: 'other', score: 99, withJobDescription: true },
  );
  const view = await useCase.execute('u1', upload());
  expect(view.previousScore).toBe(60);
});

it('returns no previous score on the first analysis', async () => {
  const { useCase } = build();
  expect((await useCase.execute('u1', upload())).previousScore).toBeNull();
});

it('does not consume or save when the analyzer fails', async () => {
  const { useCase, analyzer, usages, analyses } = build();
  vi.spyOn(analyzer, 'analyze').mockRejectedValue(new AiUnavailableError());
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    status: 503,
    code: 'ai_unavailable',
  });
  expect(usages.rows).toEqual([]);
  expect(analyses.rows).toEqual([]);
});

it('includes the ATS checks in the view', async () => {
  const { useCase } = build();
  const view = await useCase.execute('u1', upload());
  expect(view.atsChecks.map((check) => check.id)).toEqual(['email', 'phone', 'sections', 'length']);
});

it('drops gaps that point to unknown stages', async () => {
  const { useCase, analyzer, analyses } = build();
  vi.spyOn(analyzer, 'analyze').mockResolvedValue({
    score: 70,
    verdict: 'ok',
    suggestions: [],
    gaps: [
      { skill: 'SQL', stageId: 'be-s1' },
      { skill: 'Go', stageId: 'invented' },
    ],
    jobMatch: null,
  });
  await useCase.execute('u1', upload());
  expect(analyses.rows[0]?.gaps).toEqual([
    { skill: 'SQL', stageId: 'be-s1' },
    { skill: 'Go', stageId: null },
  ]);
});

it('requires onboarding before consuming', async () => {
  const { useCase, trail, usages } = build();
  trail.enrollments.enrollments.clear();
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    code: 'onboarding_required',
  });
  expect(usages.rows).toEqual([]);
});

it('forces jobMatch to null without a job description', async () => {
  const { useCase, analyzer, analyses } = build();
  vi.spyOn(analyzer, 'analyze').mockResolvedValue({
    score: 70,
    verdict: 'ok',
    suggestions: [],
    gaps: [],
    jobMatch: { keywordCoverage: 50, missingRequired: ['SQL'], termsToAdopt: [] },
  });
  const view = await useCase.execute('u1', upload());
  expect(view.jobMatch).toBeNull();
  expect(analyses.rows[0]?.jobMatch).toBeNull();
});

it('keeps jobMatch when there is a job description', async () => {
  const { useCase, analyzer } = build();
  const jobMatch = { keywordCoverage: 50, missingRequired: ['SQL'], termsToAdopt: [] };
  vi.spyOn(analyzer, 'analyze').mockResolvedValue({
    score: 70,
    verdict: 'ok',
    suggestions: [],
    gaps: [],
    jobMatch,
  });
  const view = await useCase.execute('u1', upload({ jobDescription: 'Vaga Node.js' }));
  expect(view.jobMatch).toEqual(jobMatch);
});

it('renumbers suggestion ids after grounding', async () => {
  const { useCase, analyzer, analyses } = build();
  const base = { priority: 'low' as const, title: 'T', body: 'B', quote: null, rewrite: null };
  vi.spyOn(analyzer, 'analyze').mockResolvedValue({
    score: 70,
    verdict: 'ok',
    suggestions: [
      { ...base, id: 'dup' },
      { ...base, id: 'dup' },
      { ...base, id: 'x' },
    ],
    gaps: [],
    jobMatch: null,
  });
  const view = await useCase.execute('u1', upload());
  expect(view.suggestions.map((suggestion) => suggestion.id)).toEqual(['s1', 's2', 's3']);
  expect(analyses.rows[0]?.suggestions.map((suggestion) => suggestion.id)).toEqual([
    's1',
    's2',
    's3',
  ]);
});

const tooLong = 'a'.repeat(productRules.aiTextMaxChars + 1);

it('refuses extracted resume text above the cap before the analyzer', async () => {
  const { useCase, extractor, analyzer, usages } = build();
  const spy = vi.spyOn(analyzer, 'analyze');
  extractor.texts.set(resumeText, tooLong);
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    status: 413,
    code: 'text_too_large',
  });
  expect(spy).not.toHaveBeenCalled();
  expect(usages.rows).toEqual([]);
});

it('refuses extracted linkedin text above the cap', async () => {
  const { useCase, extractor, analyzer, usages } = build();
  const spy = vi.spyOn(analyzer, 'analyze');
  extractor.texts.set('linkedin', tooLong);
  await expect(
    useCase.execute('u1', upload({ linkedinFile: Buffer.from('linkedin') })),
  ).rejects.toMatchObject({ status: 413, code: 'text_too_large' });
  expect(spy).not.toHaveBeenCalled();
  expect(usages.rows).toEqual([]);
});

it('refuses pasted texts above the cap', async () => {
  const { useCase, analyzer } = build();
  const spy = vi.spyOn(analyzer, 'analyze');
  await expect(useCase.execute('u1', upload({ file: null, text: tooLong }))).rejects.toMatchObject({
    code: 'text_too_large',
  });
  await expect(useCase.execute('u1', upload({ linkedinText: tooLong }))).rejects.toMatchObject({
    code: 'text_too_large',
  });
  expect(spy).not.toHaveBeenCalled();
});

function pending<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

it('rejects a second concurrent analysis of the same user before the analyzer', async () => {
  const { useCase, analyzer, analyses } = build();
  const gate = pending<null>();
  const original = analyzer.analyze.bind(analyzer);
  const spy = vi.spyOn(analyzer, 'analyze').mockImplementation(async (input) => {
    await gate.promise;
    return original(input);
  });
  const first = useCase.execute('u1', upload());
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    status: 409,
    code: 'analysis_in_progress',
  });
  gate.resolve(null);
  await first;
  expect(spy).toHaveBeenCalledTimes(1);
  expect(analyses.rows).toHaveLength(1);
});

it('allows concurrent analyses of different users', async () => {
  const { useCase, trail } = build();
  trail.enrollments.enrollments.set('u2', 'eixo-prova');
  const results = await Promise.all([
    useCase.execute('u1', upload()),
    useCase.execute('u2', upload()),
  ]);
  expect(results).toHaveLength(2);
});

it('releases the slot after a failure', async () => {
  const { useCase, analyzer } = build();
  vi.spyOn(analyzer, 'analyze').mockRejectedValueOnce(new AiUnavailableError());
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({ status: 503 });
  await expect(useCase.execute('u1', upload())).resolves.toBeDefined();
});

it('releases the slot after success', async () => {
  const { useCase } = build();
  await useCase.execute('u1', upload());
  await expect(useCase.execute('u1', upload())).rejects.toMatchObject({
    code: 'ai_limit_reached',
  });
});
