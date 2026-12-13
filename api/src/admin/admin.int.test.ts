import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { adminAgent } from '../../test/mentorship';
import { reviewerAgent, type StaffAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { mentorTrailStateSchema } from '../mentorship/dtos/mentorship.dto';
import { mentorTrailDetailSchema } from './dtos/admin-mentor-trail.dto';
import { mentorshipDetailSchema } from './dtos/admin-mentorship.dto';
import { reviewsSchema } from './dtos/admin.dto';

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

const decisionBodies: Record<string, object> = {
  verified: {
    decision: 'verified',
    checklist: { linkedinMatches: true, roleConfirmed: true, motivationAdequate: true },
  },
  refused: { decision: 'refused', reason: 'Perfil sem experiência na área' },
};

let idempotencySequence = 0;

function decideMentorship(reviewer: StaffAgent, userId: string, decision: string, version = 1) {
  idempotencySequence += 1;
  return reviewer
    .mutate('post', `/admin/mentorships/${userId}/decision`)
    .set('Idempotency-Key', `legacy-${idempotencySequence.toString().padStart(4, '0')}`)
    .send({ ...(decisionBodies[decision] ?? { decision }), version });
}

it('refuses students on every legacy route, admins included', async () => {
  const student = await adminAgent(testApp);
  const { user } = await onboardedAgent(testApp);
  const reviews = await student.get('/admin/reviews').expect(401);
  expect(reviews.body).toMatchObject({ code: 'admin_session_expired' });
  const mentorship = await student
    .post(`/admin/mentorships/${user.id}/decision`)
    .send({ decision: 'verified' })
    .expect(401);
  expect(mentorship.body).toMatchObject({ code: 'admin_session_expired' });
  const trail = await student
    .post('/admin/mentor-trails/ghost/decision')
    .send({ decision: 'approved' })
    .expect(401);
  expect(trail.body).toMatchObject({ code: 'admin_session_expired' });
  await testApp.request().get('/admin/reviews').expect(401);
});

it('asks the reviewer for origin and csrf on decisions', async () => {
  const { user } = await onboardedAgent(testApp);
  const reviewer = await reviewerAgent(testApp);
  const res = await reviewer.agent
    .post(`/admin/mentorships/${user.id}/decision`)
    .send({ decision: 'verified' })
    .expect(403);
  expect(res.body).toMatchObject({ code: 'origin_not_allowed' });
});

it('lists the pending application and the trail in review', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const reviewer = await reviewerAgent(testApp);
  await agent.post('/mentorship/application').send(application).expect(201);
  const first = reviewsSchema.parse((await reviewer.agent.get('/admin/reviews').expect(200)).body);
  expect(first.mentorships).toHaveLength(1);
  expect(first.mentorships[0]).toMatchObject({ userId: user.id, name: 'Ana' });
  await decideMentorship(reviewer, user.id, 'verified').expect(200);
  await agent
    .post('/mentorship/trail')
    .send({ name: 'Minha trilha', career: 'eixo-prova', steps: ['APIs'] })
    .expect(201);
  const second = reviewsSchema.parse((await reviewer.agent.get('/admin/reviews').expect(200)).body);
  expect(second.mentorships).toHaveLength(0);
  expect(second.trails).toHaveLength(1);
  expect(second.trails[0]).toMatchObject({ mentorId: user.id, mentorName: 'Ana' });
});

it('decides a trail and lets the mentor resubmit after adjust', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const reviewer = await reviewerAgent(testApp);
  await agent.post('/mentorship/application').send(application).expect(201);
  await decideMentorship(reviewer, user.id, 'verified').expect(200);
  const submitted = mentorTrailStateSchema.parse(
    (
      await agent
        .post('/mentorship/trail')
        .send({ name: 'Minha trilha', career: 'eixo-prova', steps: ['APIs'] })
        .expect(201)
    ).body,
  );
  const trailId = submitted.trail?.id ?? '';
  const decided = mentorTrailDetailSchema.parse(
    (
      await reviewer
        .mutate('post', `/admin/mentor-trails/${trailId}/decision`)
        .set('Idempotency-Key', 'legacy-trail-0001')
        .send({ decision: 'adjust', message: 'Detalhe melhor as etapas', version: 1 })
        .expect(200)
    ).body,
  );
  expect(decided).toMatchObject({ id: trailId, status: 'adjust', version: 2 });
  await agent
    .post('/mentorship/trail')
    .send({ name: 'Outra', career: 'eixo-prova', steps: ['x'] })
    .expect(201);
});

it('answers the decision errors', async () => {
  const { user } = await onboardedAgent(testApp);
  const reviewer = await reviewerAgent(testApp);
  const missing = await decideMentorship(reviewer, 'ghost', 'verified').expect(404);
  expect(missing.body).toMatchObject({ code: 'mentorship_not_found' });
  const invalid = await decideMentorship(reviewer, user.id, 'maybe').expect(422);
  expect(invalid.body).toMatchObject({ code: 'invalid_body' });
  const noTrail = await reviewer
    .mutate('post', '/admin/mentor-trails/ghost/decision')
    .set('Idempotency-Key', 'legacy-trail-0002')
    .send({ decision: 'approved', version: 1 })
    .expect(404);
  expect(noTrail.body).toMatchObject({ code: 'trail_not_found' });
});

it('refuses to decide twice', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const reviewer = await reviewerAgent(testApp);
  await agent.post('/mentorship/application').send(application).expect(201);
  const first = mentorshipDetailSchema.parse(
    (await decideMentorship(reviewer, user.id, 'verified').expect(200)).body,
  );
  expect(first.status).toBe('verified');
  const again = await decideMentorship(reviewer, user.id, 'refused', first.version).expect(409);
  expect(again.body).toMatchObject({ code: 'not_pending' });
});
