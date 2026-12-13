import { createTestApp, type TestApp } from '../../test/app';
import { insertSubscription } from '../../test/billing';
import { seedTestCatalog } from '../../test/catalog';
import { createUser, signIn } from '../../test/session';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { aiUsageSchema, interviewResultSchema, interviewSessionSchema } from './dtos/ai-tools.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

type Agent = Awaited<ReturnType<typeof onboardedAgent>>['agent'];

async function startSession(agent: Agent) {
  return interviewSessionSchema.parse((await agent.post('/ai/interviews').expect(201)).body);
}

function answersFor(session: { questions: { id: string }[] }, durationSeconds = 1) {
  return session.questions.map((question) => ({
    questionId: question.id,
    durationSeconds,
    autoSent: false,
    repeats: 0,
  }));
}

async function interviewUsed(agent: Agent): Promise<number> {
  return aiUsageSchema.parse((await agent.get('/ai/usage').expect(200)).body).interview.used;
}

function expectCode(code: string) {
  return (res: { body: unknown }) => {
    expect(res.body).toMatchObject({ code });
  };
}

it('starts without consuming and completes once', async () => {
  const { agent } = await onboardedAgent(testApp);
  const session = await startSession(agent);
  expect(session).toMatchObject({ maxAnswerSeconds: 90, maxMinutes: 10 });
  expect(session.questions).toHaveLength(5);
  expect(await interviewUsed(agent)).toBe(0);
  const answers = answersFor(session);
  const result = interviewResultSchema.parse(
    (await agent.post(`/ai/interviews/${session.id}/complete`).send({ answers }).expect(200)).body,
  );
  expect(result.score).toBe(48);
  expect(result.suggestions.map((suggestion) => suggestion.id)).toContain('i-complete');
  await agent
    .post(`/ai/interviews/${session.id}/complete`)
    .send({ answers })
    .expect(404)
    .expect(expectCode('interview_not_found'));
  expect(await interviewUsed(agent)).toBe(1);
});

it('discards the previous pending session when starting again', async () => {
  const { agent } = await onboardedAgent(testApp);
  const first = await startSession(agent);
  const second = await startSession(agent);
  await agent
    .post(`/ai/interviews/${first.id}/complete`)
    .send({ answers: answersFor(first) })
    .expect(404)
    .expect(expectCode('interview_not_found'));
  await agent
    .post(`/ai/interviews/${second.id}/complete`)
    .send({ answers: answersFor(second) })
    .expect(200);
});

it('discards a pending session on delete and answers 204 for unknown ids', async () => {
  const { agent } = await onboardedAgent(testApp);
  const session = await startSession(agent);
  await agent.delete(`/ai/interviews/${session.id}`).expect(204);
  await agent
    .post(`/ai/interviews/${session.id}/complete`)
    .send({ answers: answersFor(session) })
    .expect(404);
  await agent.delete('/ai/interviews/unknown').expect(204);
});

it('hides the session of another person', async () => {
  const { agent } = await onboardedAgent(testApp);
  const other = await onboardedAgent(testApp, { email: 'outra@nortly.dev', name: 'Outra' });
  const session = await startSession(agent);
  await other.agent
    .post(`/ai/interviews/${session.id}/complete`)
    .send({ answers: answersFor(session) })
    .expect(404);
  await other.agent.delete(`/ai/interviews/${session.id}`).expect(204);
  await agent
    .post(`/ai/interviews/${session.id}/complete`)
    .send({ answers: answersFor(session) })
    .expect(200);
});

it('validates the answers', async () => {
  const { agent } = await onboardedAgent(testApp);
  const session = await startSession(agent);
  const complete = (body: object) => agent.post(`/ai/interviews/${session.id}/complete`).send(body);
  await complete({ answers: [] }).expect(422).expect(expectCode('invalid_answers'));
  await complete({
    answers: [{ questionId: 'other', durationSeconds: 5, autoSent: false, repeats: 0 }],
  })
    .expect(422)
    .expect(expectCode('invalid_answers'));
  const [first] = answersFor(session);
  await complete({ answers: [first, first] })
    .expect(422)
    .expect(expectCode('invalid_answers'));
  await complete({ answers: [{ ...first, durationSeconds: 91 }] })
    .expect(422)
    .expect(expectCode('invalid_body'));
  await complete({}).expect(422).expect(expectCode('invalid_body'));
  expect(await interviewUsed(agent)).toBe(0);
});

it('gives cloud two questions and front-end none', async () => {
  const cloud = await onboardedAgent(testApp, { careerId: 'eixo-perfil' });
  expect((await startSession(cloud.agent)).questions).toHaveLength(2);
  const frontEnd = await onboardedAgent(testApp, {
    careerId: 'simulado-adaptativo',
    email: 'fe@nortly.dev',
    name: 'Fe',
  });
  await frontEnd.agent
    .post('/ai/interviews')
    .expect(409)
    .expect(expectCode('no_interview_questions'));
});

it('requires onboarding to start', async () => {
  const user = await createUser(testApp, { email: 'novo@nortly.dev', name: 'Novo' });
  const agent = await signIn(testApp, user.email);
  await agent.post('/ai/interviews').expect(409).expect(expectCode('onboarding_required'));
});

it('refuses to start or complete once the free use is spent', async () => {
  const { agent } = await onboardedAgent(testApp);
  const pending = await startSession(agent);
  const spent = await startSession(agent);
  await agent
    .post(`/ai/interviews/${spent.id}/complete`)
    .send({ answers: answersFor(spent) })
    .expect(200);
  await agent.post('/ai/interviews').expect(403).expect(expectCode('ai_limit_reached'));
  expect(pending.id).not.toBe(spent.id);
});

it('keeps the session pending when completion hits the limit', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const session = await startSession(agent);
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.aiUsage.create({
      data: { id: 'spent', userId: user.id, tool: 'interview', occurredAt: new Date() },
    }),
  );
  await agent
    .post(`/ai/interviews/${session.id}/complete`)
    .send({ answers: answersFor(session) })
    .expect(403)
    .expect(expectCode('ai_limit_reached'));
  await insertSubscription(testApp, user.id);
  await agent
    .post(`/ai/interviews/${session.id}/complete`)
    .send({ answers: answersFor(session) })
    .expect(200);
});

it('lets only one of two parallel completions win', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await insertSubscription(testApp, user.id);
  const session = await startSession(agent);
  const answers = answersFor(session);
  const responses = await Promise.all([
    agent.post(`/ai/interviews/${session.id}/complete`).send({ answers }),
    agent.post(`/ai/interviews/${session.id}/complete`).send({ answers }),
  ]);
  expect(responses.map((res) => res.status).sort()).toEqual([200, 404]);
  const used = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.aiUsage.count({ where: { userId: user.id, tool: 'interview' } }));
  expect(used).toBe(1);
});
