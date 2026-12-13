import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { cookieHeader, parseSetCookie } from '../../test/cookies';
import { FakeOAuthAuthorization, fakeOAuthState } from '../../test/fakes/oauth-authorization';
import { pdfWithText } from '../../test/pdf';
import { insertRoom, minutesAgo } from '../../test/rooms';
import { createUser, signIn } from '../../test/session';
import { onboardedAgent } from '../../test/trail';
import { grantXp } from '../../test/xp';
import { aiUsageSchema, interviewSessionSchema } from '../ai-tools/dtos/ai-tools.dto';
import { OAUTH_AUTHORIZATION_PROVIDER } from '../auth';
import { postDetailSchema, postListSchema, postSchema } from '../community/dtos/post.dto';
import { notificationCenterSchema } from '../notifications/dtos/notifications.dto';
import { weeklyRankingSchema } from '../ranking/dtos/ranking.dto';
import { roomDetailSchema } from '../rooms/dtos/room.dto';
import { accountInfoSchema, deleteAccountResultSchema } from './dtos/account.dto';

let testApp: TestApp;

let authorization: FakeOAuthAuthorization;

beforeEach(async () => {
  authorization = new FakeOAuthAuthorization();
  testApp = await createTestApp({
    overrides: [{ provide: OAUTH_AUTHORIZATION_PROVIDER, useValue: authorization }],
  });
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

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

it('closes the account at once and frees email and phone', async () => {
  const registered = await testApp
    .request()
    .post('/onboarding/register')
    .send({ ...answers, method: 'email', email: 'bia@nortly.dev', password: 'segredo123' })
    .expect(200);
  const old = parseSetCookie(registered);
  const oldCookies = `nortly_access=${old['nortly_access']?.value ?? ''}; nortly_refresh=${old['nortly_refresh']?.value ?? ''}`;
  const login = await testApp
    .request()
    .post('/auth/login')
    .send({ email: 'bia@nortly.dev', password: 'segredo123' })
    .expect(200);
  const bia = await signIn(testApp, 'bia@nortly.dev', 'segredo123');
  const closed = await bia.delete('/account').send({ confirmation: 'EXCLUIR' }).expect(200);
  expect(deleteAccountResultSchema.parse(closed.body)).toEqual({ ok: true, purgeWithinDays: 30 });
  expect(parseSetCookie(closed)['nortly_access']?.maxAge).toBe(0);
  await testApp.request().get('/auth/me').set('Cookie', oldCookies).expect(401);
  await testApp.request().get('/auth/me').set('Cookie', cookieHeader(login)).expect(401);
  await testApp.request().post('/auth/refresh').set('Cookie', oldCookies).expect(401);
  await testApp
    .request()
    .post('/auth/login')
    .send({ email: 'bia@nortly.dev', password: 'segredo123' })
    .expect(401);
  await testApp
    .request()
    .post('/onboarding/register')
    .send({ ...answers, method: 'email', email: 'bia@nortly.dev', password: 'outra123' })
    .expect(200);
});

it('removes what the closed account left in sight of the others', async () => {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const anaPost = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Da Ana', tag: 'duvida' }).expect(201))
      .body,
  );
  const biaPost = postSchema.parse(
    (await bia.agent.post('/community/posts').send({ text: 'Da Bia', tag: 'duvida' }).expect(201))
      .body,
  );
  await ana.agent
    .post(`/community/posts/${biaPost.id}/replies`)
    .send({ text: 'Resposta da Ana' })
    .expect(201);
  await bia.agent
    .post(`/community/posts/${anaPost.id}/replies`)
    .send({ text: 'Resposta da Bia' })
    .expect(201);
  const biaRoom = await insertRoom(testApp, { creatorId: bia.user.id, startsAt: minutesAgo(10) });
  const anaRoom = await insertRoom(testApp, { creatorId: ana.user.id, startsAt: minutesAgo(20) });
  await bia.agent.post(`/community/rooms/${anaRoom}/join`).expect(200);
  await grantXp(testApp, bia.user.id, 90, new Date());
  const before = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  expect(before.items).toHaveLength(1);

  await bia.agent.delete('/account').send({ confirmation: 'EXCLUIR' }).expect(200);

  const feed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts.map((post) => post.id)).toEqual([anaPost.id]);
  expect(feed.posts[0]?.replyCount).toBe(0);
  const removed = postDetailSchema.parse(
    (await ana.agent.get(`/community/posts/${biaPost.id}`).expect(200)).body,
  );
  expect(removed.visibility).toBe('removed');
  if (removed.visibility === 'removed') {
    expect(removed.replies.map((reply) => reply.text)).toEqual(['Resposta da Ana']);
  }
  const thread = postDetailSchema.parse(
    (await ana.agent.get(`/community/posts/${anaPost.id}`).expect(200)).body,
  );
  if (thread.visibility !== 'visible') throw new Error('expected a visible post');
  expect(thread.replies).toEqual([]);
  const ranking = weeklyRankingSchema.parse(
    (await ana.agent.get('/ranking/weekly').expect(200)).body,
  );
  expect(ranking.top.map((entry) => entry.nickname)).not.toContain('Bia');
  const room = roomDetailSchema.parse(
    (await ana.agent.get(`/community/rooms/${biaRoom}`).expect(200)).body,
  );
  expect(room.status).toBe('cancelled');
  const livePresence = roomDetailSchema.parse(
    (await ana.agent.get(`/community/rooms/${anaRoom}`).expect(200)).body,
  );
  expect(livePresence.participants.map((person) => person.name)).toEqual([]);
  const after = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  expect(after.items).toEqual([]);
});

it('describes the account, unblocks people and clears saved results', async () => {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const account = accountInfoSchema.parse((await ana.agent.get('/account').expect(200)).body);
  expect(account).toMatchObject({
    name: 'Ana',
    provider: 'email',
    blocked: [],
    savedResults: { resume: 0, interview: 0 },
  });
  expect(account.passwordChangedAt).not.toBeNull();
  await ana.agent.post('/community/blocks').send({ userId: bia.user.id }).expect(201);
  const blocked = accountInfoSchema.parse((await ana.agent.get('/account').expect(200)).body);
  expect(blocked.blocked).toEqual([{ id: bia.user.id, name: 'Bia' }]);
  const unblocked = accountInfoSchema.parse(
    (await ana.agent.delete(`/account/blocks/${bia.user.id}`).expect(200)).body,
  );
  expect(unblocked.blocked).toEqual([]);
  const again = await ana.agent.delete(`/account/blocks/${bia.user.id}`).expect(404);
  expect(again.body).toMatchObject({ code: 'not_found' });
  const cleared = accountInfoSchema.parse(
    (await ana.agent.delete('/account/saved-results/resume').expect(200)).body,
  );
  expect(cleared.savedResults).toEqual({ resume: 0, interview: 0 });
  const unknown = await ana.agent.delete('/account/saved-results/photos').expect(404);
  expect(unknown.body).toMatchObject({ code: 'not_found' });
});

it('sends a password reset only to accounts that have a password', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/account/password-reset').expect(200);
  authorization.profile = { subject: 'g-1', email: 'g@nortly.dev', name: 'G' };
  const google = await testApp
    .request()
    .get('/auth/oauth/google/callback')
    .query({ code: 'code-1', state: fakeOAuthState })
    .set('Cookie', `nortly_oauth_state=${fakeOAuthState}`)
    .expect(302);
  const refused = await testApp
    .request()
    .post('/account/password-reset')
    .set('Cookie', cookieHeader(google))
    .expect(409);
  expect(refused.body).toMatchObject({ code: 'no_password' });
});

it('needs the exact confirmation word to delete', async () => {
  const user = await createUser(testApp, { email: 'x@nortly.dev' });
  const agent = await signIn(testApp, user.email);
  for (const body of [{ confirmation: 'excluir' }, { confirmation: '' }, {}]) {
    const res = await agent.delete('/account').send(body).expect(422);
    expect(res.body).toMatchObject({ code: 'confirmation_required' });
  }
  await agent.get('/account').expect(200);
});

it('requires a session', async () => {
  await testApp.request().get('/account').expect(401);
  await testApp.request().delete('/account').send({ confirmation: 'EXCLUIR' }).expect(401);
});

it('counts saved ai results and clears them without giving the quota back', async () => {
  const { agent } = await onboardedAgent(testApp);
  const pdf = pdfWithText('Experiencia: 3 anos. Projetos: API com 40% menos latencia. Formacao.');
  await agent.post('/ai/resume/analyses').attach('file', pdf, 'curriculo.pdf').expect(201);
  const session = interviewSessionSchema.parse(
    (await agent.post('/ai/interviews').expect(201)).body,
  );
  const answers = session.questions.map((question) => ({
    questionId: question.id,
    durationSeconds: 1,
    autoSent: false,
    repeats: 0,
  }));
  await agent.post(`/ai/interviews/${session.id}/complete`).send({ answers }).expect(200);
  const before = accountInfoSchema.parse((await agent.get('/account').expect(200)).body);
  expect(before.savedResults).toEqual({ resume: 1, interview: 1 });
  const cleared = accountInfoSchema.parse(
    (await agent.delete('/account/saved-results/resume').expect(200)).body,
  );
  expect(cleared.savedResults).toEqual({ resume: 0, interview: 1 });
  const latest = await agent.get('/ai/resume/analyses/latest').expect(200);
  expect(latest.body).toEqual({ analysis: null });
  const usage = aiUsageSchema.parse((await agent.get('/ai/usage').expect(200)).body);
  expect(usage.resume.used).toBe(1);
});
