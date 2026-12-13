import { createTestApp, type TestApp } from '../../test/app';
import { insertSubscription } from '../../test/billing';
import { seedTestCatalog } from '../../test/catalog';
import { pdfWithText } from '../../test/pdf';
import { onboardedAgent } from '../../test/trail';
import { AiUnavailableError } from '../common/app-error';
import { productRules } from '../config/product-rules';
import { rateLimits } from '../config/rate-limits';
import { DatabaseService } from '../database/database.service';
import {
  aiUsageSchema,
  latestResumeAnalysisSchema,
  resumeAnalysisSchema,
} from './dtos/ai-tools.dto';
import { RESUME_ANALYZER } from './interfaces/resume-analyzer';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const pastedResume = 'Experiencia: 3 anos com Node.js. Projetos: API com 40% menos latencia.';

function counts() {
  return testApp.app.get(DatabaseService).transaction(async (tx) => ({
    analyses: await tx.resumeAnalysis.count(),
    usages: await tx.aiUsage.count(),
  }));
}

it('analyzes a pdf once a month on the free plan', async () => {
  const { agent } = await onboardedAgent(testApp);
  const pdf = pdfWithText('Experiencia: 3 anos. Projetos: API com 40% menos latencia. Formacao.');
  const created = resumeAnalysisSchema.parse(
    (await agent.post('/ai/resume/analyses').attach('file', pdf, 'curriculo-erro.pdf').expect(201))
      .body,
  );
  expect(created.score).toBeGreaterThan(0);
  const usage = aiUsageSchema.parse((await agent.get('/ai/usage').expect(200)).body);
  expect(usage).toMatchObject({ tier: 'free', limit: 1, resume: { used: 1, remaining: 0 } });
  await agent
    .post('/ai/resume/analyses')
    .attach('file', pdf, 'curriculo.pdf')
    .expect(403)
    .expect((res) => {
      expect(res.body).toMatchObject({ code: 'ai_limit_reached' });
    });
  const latest = latestResumeAnalysisSchema.parse(
    (await agent.get('/ai/resume/analyses/latest').expect(200)).body,
  );
  expect(latest.analysis?.id).toBe(created.id);
});

it('analyzes pasted text with github and linkedin', async () => {
  const { agent } = await onboardedAgent(testApp);
  const created = resumeAnalysisSchema.parse(
    (
      await agent
        .post('/ai/resume/analyses')
        .field('text', pastedResume)
        .field('github', 'https://github.com/ana-dev')
        .field('linkedinText', 'Formacao em sistemas')
        .expect(201)
    ).body,
  );
  expect(created.suggestions.map((suggestion) => suggestion.id)).toEqual(['s1']);
});

it('refuses unreadable, oversized and non pdf uploads without consuming', async () => {
  const { agent } = await onboardedAgent(testApp);
  const post = () => agent.post('/ai/resume/analyses');
  const expectCode = (status: number, code: string) => (res: { status: number; body: unknown }) => {
    expect(res.status).toBe(status);
    expect(res.body).toMatchObject({ code });
  };
  await post().field('text', 'a'.repeat(39)).expect(expectCode(422, 'resume_unreadable'));
  const oversized = Buffer.concat([
    pdfWithText('x'),
    Buffer.alloc(productRules.aiResumeMaxBytes + 1 - pdfWithText('x').length, 32),
  ]);
  await post().attach('file', oversized, 'cv.pdf').expect(expectCode(413, 'file_too_large'));
  await post()
    .attach('file', Buffer.from('oi'), 'cv.pdf')
    .expect(expectCode(415, 'unsupported_file'));
  await post()
    .attach('file', pdfWithText(''), 'cv.pdf')
    .expect(expectCode(422, 'resume_unreadable'));
  await post()
    .field('text', 'a'.repeat(productRules.aiTextMaxChars + 1))
    .expect(expectCode(413, 'text_too_large'));
  await post().send({ text: pastedResume }).expect(expectCode(422, 'invalid_body'));
  await post()
    .field('text', pastedResume)
    .field('github', 'not a user!')
    .expect(expectCode(422, 'invalid_body'));
  expect(await counts()).toEqual({ analyses: 0, usages: 0 });
});

it('stops a paid user after ten analyses', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await insertSubscription(testApp, user.id);
  for (let index = 0; index < productRules.aiPaidMonthlyLimit; index += 1) {
    await agent.post('/ai/resume/analyses').field('text', pastedResume).expect(201);
  }
  const usage = aiUsageSchema.parse((await agent.get('/ai/usage').expect(200)).body);
  expect(usage).toMatchObject({ tier: 'paid', limit: 10, resume: { used: 10, remaining: 0 } });
  await agent
    .post('/ai/resume/analyses')
    .field('text', pastedResume)
    .expect(403)
    .expect((res) => {
      expect(res.body).toMatchObject({ code: 'ai_limit_reached' });
    });
});

it('lets only one of two parallel analyses run and use the slot', async () => {
  const { agent } = await onboardedAgent(testApp);
  const responses = await Promise.all([
    agent.post('/ai/resume/analyses').field('text', pastedResume),
    agent.post('/ai/resume/analyses').field('text', pastedResume),
  ]);
  expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
  expect(responses.find((res) => res.status === 409)?.body).toMatchObject({
    code: 'analysis_in_progress',
  });
  expect(await counts()).toEqual({ analyses: 1, usages: 1 });
});

it('stores the analysis metadata columns', async () => {
  const columns = await testApp.app.get(DatabaseService).transaction(
    (tx) => tx.$queryRaw<{ column_name: string }[]>`
      select column_name from information_schema.columns
      where table_schema = current_schema() and table_name = 'resume_analyses'
      order by column_name`,
  );
  expect(columns.map((column) => column.column_name)).toEqual([
    'ats_checks',
    'career_id',
    'created_at',
    'gaps',
    'id',
    'job_match',
    'model_id',
    'score',
    'suggestions',
    'user_id',
    'verdict',
    'with_job_description',
  ]);
});

it('accepts a job description', async () => {
  const { agent } = await onboardedAgent(testApp);
  const created = resumeAnalysisSchema.parse(
    (
      await agent
        .post('/ai/resume/analyses')
        .field('text', pastedResume)
        .field('jobDescription', 'Vaga de back-end com Node.js')
        .expect(201)
    ).body,
  );
  expect(created.withJobDescription).toBe(true);
});

it('refuses a job description over the limit without consuming', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent
    .post('/ai/resume/analyses')
    .field('text', pastedResume)
    .field('jobDescription', 'a'.repeat(productRules.aiJobDescriptionMaxChars + 1))
    .expect(422)
    .expect((res) => {
      expect(res.body).toMatchObject({ code: 'invalid_body' });
    });
  expect(await counts()).toEqual({ analyses: 0, usages: 0 });
});

it('hides a legacy heuristic analysis from latest', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.resumeAnalysis.create({
      data: { id: 'legacy', userId: user.id, score: 50, suggestions: [], createdAt: new Date() },
    }),
  );
  const latest = latestResumeAnalysisSchema.parse(
    (await agent.get('/ai/resume/analyses/latest').expect(200)).body,
  );
  expect(latest).toEqual({ analysis: null });
});

describe('when the analyzer is unavailable', () => {
  beforeEach(async () => {
    await testApp.close();
    testApp = await createTestApp({
      overrides: [
        {
          provide: RESUME_ANALYZER,
          useValue: {
            modelId: 'x',
            analyze: () => Promise.reject(new AiUnavailableError()),
          },
        },
      ],
    });
    await seedTestCatalog(testApp);
  });

  it('returns 503 ai_unavailable without consuming', async () => {
    const { agent } = await onboardedAgent(testApp);
    await agent
      .post('/ai/resume/analyses')
      .field('text', pastedResume)
      .expect(503)
      .expect((res) => {
        expect(res.body).toMatchObject({ code: 'ai_unavailable' });
      });
    const usage = aiUsageSchema.parse((await agent.get('/ai/usage').expect(200)).body);
    expect(usage.resume).toEqual({ used: 0, remaining: 1 });
    expect(await counts()).toEqual({ analyses: 0, usages: 0 });
  });
});

it('returns no analysis before the first one', async () => {
  const { agent } = await onboardedAgent(testApp);
  const latest = latestResumeAnalysisSchema.parse(
    (await agent.get('/ai/resume/analyses/latest').expect(200)).body,
  );
  expect(latest).toEqual({ analysis: null });
});

it('requires a session', async () => {
  await testApp.request().get('/ai/usage').expect(401);
  await testApp.request().get('/ai/resume/analyses/latest').expect(401);
  await testApp.request().post('/ai/resume/analyses').field('text', pastedResume).expect(401);
});

it('rate limits the analysis route to three per minute', async () => {
  await testApp.close();
  testApp = await createTestApp({ env: { RATE_LIMIT_ENABLED: 'true' } });
  await seedTestCatalog(testApp);
  const { agent } = await onboardedAgent(testApp);
  for (let attempt = 0; attempt < rateLimits.analyzeResume.max; attempt += 1) {
    await agent.post('/ai/resume/analyses').send({}).expect(422);
  }
  await agent.post('/ai/resume/analyses').send({}).expect(429);
});
