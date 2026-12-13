import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { publishSecondRevision } from '../../test/catalog-revisions';
import { createUser, signIn } from '../../test/session';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { trailSchema } from '../trail/dtos/trail.dto';
import {
  careersResponseSchema,
  completeOnboardingResultSchema,
  discoveryQuestionsResponseSchema,
  discoveryResponseSchema,
  registerResultSchema,
} from './dtos/onboarding.dto';

const answers = {
  nickname: 'Bia',
  phone: '(11) 91234-5678',
  level: 'courses',
  startingPoint: 'studying',
  knowsGoal: true,
  careerId: 'eixo-prova',
  reminderTime: '19:30',
  discoveryAnswers: [],
};

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function countUsers(): Promise<number> {
  return testApp.app.get(DatabaseService).transaction((tx) => tx.user.count());
}

function waitlistRows(): Promise<number> {
  return testApp.app.get(DatabaseService).transaction((tx) => tx.careerWaitlistEntry.count());
}

describe('public catalog', () => {
  it('lists careers with the first task and hides unpublished stages', async () => {
    const res = await testApp.request().get('/onboarding/careers').expect(200);
    const { careers } = careersResponseSchema.parse(res.body);
    expect(careers.find((career) => career.id === 'eixo-prova')?.firstTask?.id).toBe('be-t1');
    expect(careers.find((career) => career.id === 'simulado-adaptativo')).toMatchObject({
      stages: [],
      firstTask: null,
    });
  });

  it('serves discovery questions without weights and suggests careers', async () => {
    const res = await testApp.request().get('/onboarding/discovery').expect(200);
    discoveryQuestionsResponseSchema.parse(res.body);
    expect(JSON.stringify(res.body)).not.toContain('weights');
    const suggestions = await testApp
      .request()
      .post('/onboarding/discovery')
      .send({ answers: [{ questionId: 'd2', optionId: 'd2-b' }] })
      .expect(200);
    expect(discoveryResponseSchema.parse(suggestions.body).suggestions[0]).toMatchObject({
      careerId: 'eixo-prova',
    });
  });

  it('rejects malformed discovery answers', async () => {
    const res = await testApp
      .request()
      .post('/onboarding/discovery')
      .send({ answers: 'x' })
      .expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_answers' });
  });
});

describe('waitlist', () => {
  it('accepts an anonymous visitor without recording', async () => {
    await testApp.request().post('/onboarding/careers/front-end/waitlist').expect(200);
    expect(await waitlistRows()).toBe(0);
  });

  it('records a logged user only once', async () => {
    const { agent } = await onboardedAgent(testApp);
    await agent.post('/onboarding/careers/front-end/waitlist').expect(200);
    await agent.post('/onboarding/careers/front-end/waitlist').expect(200);
    expect(await waitlistRows()).toBe(1);
  });

  it('rejects a published or unknown career', async () => {
    const published = await testApp
      .request()
      .post('/onboarding/careers/back-end/waitlist')
      .expect(409);
    expect(published.body).toMatchObject({ code: 'career_published' });
    const unknown = await testApp.request().post('/onboarding/careers/nope/waitlist').expect(404);
    expect(unknown.body).toMatchObject({ code: 'career_not_found' });
  });
});

describe('register', () => {
  it('registers by email, normalizes the address and opens the trail', async () => {
    const agent = testApp.request();
    const res = await agent
      .post('/onboarding/register')
      .send({ ...answers, method: 'email', email: '  BIA@Nortly.dev ', password: 'segredo123' })
      .expect(200);
    expect(registerResultSchema.parse(res.body)).toMatchObject({
      careerId: 'eixo-prova',
      firstTaskId: 'be-t1',
      user: { name: 'Bia', email: 'bia@nortly.dev', onboardingCompleted: true },
    });
    await agent.get('/trail').expect(200);
    await agent.post('/auth/logout').expect(200);
    await signIn(testApp, 'bia@nortly.dev', 'segredo123');
  });

  it('refuses a second account with the same email', async () => {
    const body = { ...answers, method: 'email', email: 'bia@nortly.dev', password: 'segredo123' };
    await testApp.request().post('/onboarding/register').send(body).expect(200);
    const res = await testApp
      .request()
      .post('/onboarding/register')
      .send({ ...body, phone: '(21) 98888-7777' })
      .expect(409);
    expect(res.body).toMatchObject({ code: 'email_taken' });
  });

  it('requires a password for email sign-up', async () => {
    const res = await testApp
      .request()
      .post('/onboarding/register')
      .send({ ...answers, method: 'email', email: 'bia@nortly.dev' })
      .expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_account' });
  });

  it('rejects unpublished careers, taken phones and bad answers', async () => {
    const base = { ...answers, method: 'email', email: 'bia@nortly.dev', password: 'segredo123' };
    const unpublished = await testApp
      .request()
      .post('/onboarding/register')
      .send({ ...base, careerId: 'simulado-adaptativo' })
      .expect(422);
    expect(unpublished.body).toMatchObject({ code: 'career_unavailable' });
    expect(await countUsers()).toBe(1);
    await testApp.request().post('/onboarding/register').send(base).expect(200);
    const taken = await testApp
      .request()
      .post('/onboarding/register')
      .send({ ...base, email: 'outra@nortly.dev' })
      .expect(409);
    expect(taken.body).toMatchObject({ code: 'phone_taken' });
    const bad = await testApp
      .request()
      .post('/onboarding/register')
      .send({ ...base, nickname: 'B' })
      .expect(422);
    expect(bad.body).toMatchObject({ code: 'invalid_onboarding' });
  });

  it('signs an already onboarded oauth account in without overwriting it', async () => {
    const { user } = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
    const session = testApp.request();
    const res = await session
      .post('/onboarding/register')
      .send({
        ...answers,
        careerId: 'eixo-perfil',
        method: 'google',
        email: 'ana@nortly.dev',
        phone: '(21) 98888-7777',
      })
      .expect(200);
    expect(registerResultSchema.parse(res.body)).toMatchObject({
      careerId: 'eixo-prova',
      user: { id: user.id, name: user.name },
    });
    const trail = trailSchema.parse((await session.get('/trail').expect(200)).body);
    expect(trail.career.id).toBe('eixo-prova');
    expect(await countUsers()).toBe(2);
    const stored = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.user.findUnique({ where: { id: user.id } }));
    expect(stored).toMatchObject({ name: user.name, phone: null });
  });

  it('rejects any register method other than email', async () => {
    for (const method of ['google', 'github']) {
      const res = await testApp
        .request()
        .post('/onboarding/register')
        .send({ ...answers, method, email: 'caio@nortly.dev' })
        .expect(422);
      expect(res.body).toMatchObject({ code: 'invalid_onboarding' });
    }
  });
});

describe('register limits', () => {
  it('rejects an oversized password or email so the account can always log in', async () => {
    const base = { ...answers, method: 'email', email: 'bia@nortly.dev', password: 'segredo123' };
    for (const patch of [
      { password: 'a'.repeat(1025) },
      { email: `${'a'.repeat(250)}@nortly.dev` },
    ]) {
      const res = await testApp
        .request()
        .post('/onboarding/register')
        .send({ ...base, ...patch })
        .expect(422);
      expect(res.body).toMatchObject({ code: 'invalid_onboarding' });
    }
  });
});

describe('complete', () => {
  it('completes once for an oauth user without onboarding', async () => {
    await createUser(testApp, { email: 'novo@nortly.dev', provider: 'google' });
    const agent = await signIn(testApp, 'novo@nortly.dev');
    const res = await agent.post('/onboarding/complete').send(answers).expect(200);
    expect(completeOnboardingResultSchema.parse(res.body)).toEqual({
      careerId: 'eixo-prova',
      firstTaskId: 'be-t1',
    });
    const again = await agent.post('/onboarding/complete').send(answers).expect(409);
    expect(again.body).toMatchObject({ code: 'onboarding_completed' });
  });

  it('requires a session and a valid body', async () => {
    await testApp.request().post('/onboarding/complete').send(answers).expect(401);
    await createUser(testApp, { email: 'novo@nortly.dev' });
    const agent = await signIn(testApp, 'novo@nortly.dev');
    const res = await agent
      .post('/onboarding/complete')
      .send({ ...answers, phone: '123' })
      .expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_onboarding' });
  });
});

describe('enrollment', () => {
  function enrollmentOf(email: string) {
    return testApp.app.get(DatabaseService).transaction(async (tx) => {
      const user = await tx.user.findUniqueOrThrow({ where: { email } });
      return tx.trailEnrollment.findUniqueOrThrow({ where: { userId: user.id } });
    });
  }

  const register = (email: string) =>
    testApp
      .request()
      .post('/onboarding/register')
      .send({ ...answers, method: 'email', email, password: 'segredo123' })
      .expect(200);

  it('enrolls in the chosen career and follows the revision that becomes current', async () => {
    await register('primeira@nortly.dev');
    expect((await enrollmentOf('primeira@nortly.dev')).careerId).toBe('eixo-prova');
    const second = await publishSecondRevision(testApp);
    const agent = await signIn(testApp, 'primeira@nortly.dev');
    const trail = trailSchema.parse((await agent.get('/trail').expect(200)).body);
    expect(trail.stage?.id).toBe(second.stageId);
  });

  it('refuses a published career that has no current revision', async () => {
    await testApp.app
      .get(DatabaseService)
      .transaction((tx) =>
        tx.career.update({ where: { id: 'eixo-prova' }, data: { currentRevisionId: null } }),
      );
    const res = await testApp
      .request()
      .post('/onboarding/register')
      .send({ ...answers, method: 'email', email: 'bia@nortly.dev', password: 'segredo123' })
      .expect(422);
    expect(res.body).toMatchObject({ code: 'career_unavailable' });
  });
});
