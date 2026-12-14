import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { decideTrailOverHttp } from '../../test/mentor-trails';
import { carlaAgent, decideOverHttp, verifyMentor } from '../../test/mentorship';
import { reviewerAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { mentorshipStateSchema, mentorTrailStateSchema } from './dtos/mentorship.dto';
import { SubmitMentorTrailUseCase } from './use-cases/submit-mentor-trail.use-case';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const application = {
  linkedinUrl: 'linkedin.com/in/ana-souza',
  jobTitle: 'Analista',
  reason: 'Quero ajudar quem começa.',
  consent: true,
};

const trailInput = { name: 'Minha trilha', career: 'eixo-prova', steps: ['APIs'] };

it('walks an application from none to verified and lets the mentor submit a trail', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const none = mentorshipStateSchema.parse((await agent.get('/mentorship').expect(200)).body);
  expect(none.status).toBe('none');
  const applied = mentorshipStateSchema.parse(
    (await agent.post('/mentorship/application').send(application).expect(201)).body,
  );
  expect(applied).toMatchObject({
    status: 'pending',
    linkedinUrl: 'linkedin.com/in/ana-souza',
    jobTitle: 'Analista',
  });
  await agent.post('/mentorship/application').send(application).expect(409);
  const reviewer = await reviewerAgent(testApp);
  await decideOverHttp(reviewer, user.id, 'verified').expect(200);
  const trail = mentorTrailStateSchema.parse(
    (await agent.post('/mentorship/trail').send(trailInput).expect(201)).body,
  );
  expect(trail.trail).toMatchObject({ status: 'review', career: 'eixo-prova', steps: ['APIs'] });
  const again = await agent
    .post('/mentorship/trail')
    .send({ name: 'Outra', career: 'eixo-prova', steps: ['x'] })
    .expect(409);
  expect(again.body).toMatchObject({ code: 'trail_in_review' });
});

it('rejects an invalid application', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent
    .post('/mentorship/application')
    .send({ ...application, consent: false })
    .expect(422);
  expect(res.body).toMatchObject({ code: 'invalid_application' });
});

it('keeps trails for verified mentors with a published career and steps', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const denied = await agent.post('/mentorship/trail').send(trailInput).expect(403);
  expect(denied.body).toMatchObject({ code: 'not_verified' });
  await agent.post('/mentorship/application').send(application).expect(201);
  const reviewer = await reviewerAgent(testApp);
  await decideOverHttp(reviewer, user.id, 'verified').expect(200);
  const unpublished = await agent
    .post('/mentorship/trail')
    .send({ ...trailInput, career: 'simulado-adaptativo' })
    .expect(422);
  expect(unpublished.body).toMatchObject({ code: 'invalid_trail' });
  const empty = await agent
    .post('/mentorship/trail')
    .send({ ...trailInput, steps: [] })
    .expect(422);
  expect(empty.body).toMatchObject({ code: 'invalid_trail' });
});

it('lets a refused applicant retry only after the wait', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await agent.post('/mentorship/application').send(application).expect(201);
  const reviewer = await reviewerAgent(testApp);
  await decideOverHttp(reviewer, user.id, 'refused').expect(200);
  const state = mentorshipStateSchema.parse((await agent.get('/mentorship').expect(200)).body);
  expect(state.status).toBe('refused');
  expect(state.retryAvailableAt).not.toBeNull();
  const res = await agent.post('/mentorship/application').send(application).expect(409);
  expect(res.body).toMatchObject({ code: 'retry_too_soon' });
});

it('connects linkedin from the mentorship page', async () => {
  const { agent } = await onboardedAgent(testApp);
  const state = mentorshipStateSchema.parse(
    (await agent.post('/mentorship/linkedin').expect(200)).body,
  );
  expect(state.linkedinUrl).toBe('linkedin.com/in/ana');
});

it('has no prototype endpoints and needs a session', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/mentorship/prototype').expect(404);
  await testApp.request().get('/mentorship').expect(401);
  await testApp.request().get('/mentorship/trail').expect(401);
});

it('returns null before the first trail', async () => {
  const { agent } = await onboardedAgent(testApp);
  expect(
    mentorTrailStateSchema.parse((await agent.get('/mentorship/trail').expect(200)).body),
  ).toEqual({ trail: null, decisionMessage: null });
});

it('shows the staff message on the trail only after adjust or refused', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await verifyMentor(testApp, user.id);
  const reviewer = await reviewerAgent(testApp);
  const read = async () =>
    mentorTrailStateSchema.parse((await agent.get('/mentorship/trail').expect(200)).body);
  const submitted = mentorTrailStateSchema.parse(
    (await agent.post('/mentorship/trail').send(trailInput).expect(201)).body,
  );
  expect(submitted.decisionMessage).toBeNull();
  expect((await read()).decisionMessage).toBeNull();
  const trailId = submitted.trail?.id ?? '';
  await decideTrailOverHttp(reviewer, trailId, {
    decision: 'adjust',
    message: 'Detalhe melhor as etapas',
  }).expect(200);
  expect(await read()).toMatchObject({
    trail: { status: 'adjust' },
    decisionMessage: 'Detalhe melhor as etapas',
  });
  await agent
    .post('/mentorship/trail')
    .send({ ...trailInput, name: 'Segunda' })
    .expect(201);
  expect((await read()).decisionMessage).toBeNull();
});

it('keeps the message of an approved trail empty', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await verifyMentor(testApp, user.id);
  const reviewer = await reviewerAgent(testApp);
  const submitted = mentorTrailStateSchema.parse(
    (await agent.post('/mentorship/trail').send(trailInput).expect(201)).body,
  );
  await decideTrailOverHttp(reviewer, submitted.trail?.id ?? '', { decision: 'approved' }).expect(
    200,
  );
  const state = mentorTrailStateSchema.parse(
    (await agent.get('/mentorship/trail').expect(200)).body,
  );
  expect(state).toMatchObject({ trail: { status: 'approved' }, decisionMessage: null });
});

it('accepts one trail when a verified mentor submits many in parallel', async () => {
  const { user } = await onboardedAgent(testApp);
  await verifyMentor(testApp, user.id);
  const useCase = testApp.app.get(SubmitMentorTrailUseCase);
  const results = await Promise.allSettled(
    Array.from({ length: 40 }, (_, index) =>
      useCase.execute(user.id, { ...trailInput, name: `Trilha ${index}` }),
    ),
  );
  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
  const rejected = results.flatMap((result) =>
    result.status === 'rejected' ? [result.reason as unknown] : [],
  );
  expect(rejected).toHaveLength(39);
  for (const reason of rejected) expect(reason).toMatchObject({ code: 'trail_in_review' });
  const rows = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.mentorTrail.count({ where: { mentorId: user.id, status: 'review' } }));
  expect(rows).toBe(1);
});

it('keeps the refused application when the applicant sends a new one', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await agent.post('/mentorship/application').send(application).expect(201);
  const reviewer = await reviewerAgent(testApp);
  await decideOverHttp(reviewer, user.id, 'refused').expect(200);
  const database = testApp.app.get(DatabaseService);
  await database.transaction((tx) =>
    tx.mentorship.update({
      where: { userId: user.id },
      data: { decidedAt: new Date(Date.now() - 8 * 86_400_000) },
    }),
  );
  const resent = mentorshipStateSchema.parse(
    (
      await agent
        .post('/mentorship/application')
        .send({ ...application, jobTitle: 'Dev pleno' })
        .expect(201)
    ).body,
  );
  expect(resent).toMatchObject({ status: 'pending', jobTitle: 'Dev pleno' });
  const stored = await database.transaction(async (tx) => ({
    mentorship: await tx.mentorship.findUniqueOrThrow({ where: { userId: user.id } }),
    applications: await tx.mentorshipApplication.findMany({
      where: { userId: user.id },
      orderBy: { submittedAt: 'asc' },
    }),
  }));
  expect(stored.applications.map((row) => [row.jobTitle, row.status])).toEqual([
    ['Analista', 'refused'],
    ['Dev pleno', 'pending'],
  ]);
  expect(stored.mentorship).toMatchObject({
    version: 3,
    currentApplicationId: stored.applications[1]?.id,
  });
});

it('adds the refusal reason only while the request is refused', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const pending = mentorshipStateSchema.parse(
    (await agent.post('/mentorship/application').send(application).expect(201)).body,
  );
  expect(pending.decisionReason).toBeNull();
  const reviewer = await reviewerAgent(testApp);
  await decideOverHttp(reviewer, user.id, 'refused').expect(200);
  const refusedRes = await agent.get('/mentorship').expect(200);
  const refused = mentorshipStateSchema.parse(refusedRes.body);
  expect(refused).toEqual({
    ...pending,
    status: 'refused',
    retryAvailableAt: refused.retryAvailableAt,
    decisionReason: 'Perfil sem experiência na área',
  });
  expect(Object.keys(refusedRes.body as object).sort()).toEqual(
    [
      'status',
      'linkedinUrl',
      'jobTitle',
      'submittedAt',
      'retryAvailableAt',
      'reviewBusinessDays',
      'retryDays',
      'decisionReason',
      'bio',
    ].sort(),
  );
});

it('keeps the refusal reason away from a verified mentor', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  await agent.post('/mentorship/application').send(application).expect(201);
  const reviewer = await reviewerAgent(testApp);
  await decideOverHttp(reviewer, user.id, 'verified').expect(200);
  const state = mentorshipStateSchema.parse((await agent.get('/mentorship').expect(200)).body);
  expect(state).toMatchObject({ status: 'verified', decisionReason: null });
});

describe('PATCH /profile/mentor-bio', () => {
  it('lets a verified mentor edit the bio and shows it on the public profile', async () => {
    const carla = await carlaAgent(testApp);
    const viewer = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
    const state = mentorshipStateSchema.parse(
      (await carla.agent.patch('/profile/mentor-bio').send({ bio: '  Ensino APIs.  ' }).expect(200))
        .body,
    );
    expect(state.bio).toBe('Ensino APIs.');
    const profile = await viewer.agent.get(`/community/people/${carla.user.id}`).expect(200);
    expect(profile.body).toMatchObject({ mentor: { bio: 'Ensino APIs.' } });
  });

  it('refuses the bio of a non mentor and an invalid body', async () => {
    const carla = await carlaAgent(testApp);
    const plain = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
    const refused = await plain.agent.patch('/profile/mentor-bio').send({ bio: 'Oi' }).expect(403);
    expect(refused.body).toMatchObject({ code: 'not_a_mentor' });
    const candidate = await onboardedAgent(testApp, { email: 'caio@nortly.dev', name: 'Caio' });
    await candidate.agent.post('/mentorship/application').send(application).expect(201);
    await candidate.agent.patch('/profile/mentor-bio').send({ bio: 'Oi' }).expect(403);
    for (const bio of ['x'.repeat(601), '   ']) {
      const res = await carla.agent.patch('/profile/mentor-bio').send({ bio }).expect(422);
      expect(res.body).toMatchObject({ code: 'invalid_body' });
    }
  });

  it('requires a session', async () => {
    await testApp.request().patch('/profile/mentor-bio').send({ bio: 'Oi' }).expect(401);
  });
});
