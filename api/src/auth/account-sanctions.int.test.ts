import { createTestApp, type TestApp } from '../../test/app';
import { createUser, seedPassword, signIn } from '../../test/session';
import { DatabaseService } from '../database/database.service';
import { AccessCache } from './access-cache';
import { AccountAccess } from './account-access';
import { OAUTH_AUTHORIZATION_PROVIDER } from './interfaces/oauth-authorization';

let testApp: TestApp;

const stubAuthorization = {
  begin: () => {
    throw new Error('not used');
  },
  complete: () => Promise.resolve({ subject: 'stub-ana', email: 'ana@nortly.dev', name: 'Ana' }),
  stateCookieOptions: () => ({}),
};

beforeEach(async () => {
  testApp = await createTestApp({
    overrides: [{ provide: OAUTH_AUTHORIZATION_PROVIDER, useValue: stubAuthorization }],
  });
});

afterEach(async () => {
  await testApp.close();
});

async function sanction(kind: 'suspension' | 'ban', userId: string, days = 7) {
  const command = {
    userId,
    reason: 'Conteúdo ofensivo',
    caseId: null,
    actorId: 'staff-1',
    expectedVersion: null,
  };
  const outcome = await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      kind === 'ban'
        ? testApp.app.get(AccountAccess).ban(tx, command, new Date())
        : testApp.app.get(AccountAccess).suspend(tx, { ...command, days }, new Date()),
    );
  testApp.app.get(AccessCache).invalidate(userId);
  return outcome;
}

it('answers 403 to a suspended student holding a valid access token', async () => {
  const user = await createUser(testApp, { email: 'ana@nortly.dev' });
  const agent = await signIn(testApp, user.email);
  await agent.get('/auth/me').expect(200);
  await sanction('suspension', user.id);
  const res = await agent.get('/auth/me').expect(403);
  expect(res.body).toMatchObject({ code: 'account_suspended' });
  expect(res.body).toHaveProperty('details.until');
});

it('answers 403 account_banned to a banned student on any authenticated route', async () => {
  const user = await createUser(testApp, { email: 'ana@nortly.dev' });
  const agent = await signIn(testApp, user.email);
  await sanction('ban', user.id);
  const res = await agent.get('/trail').expect(403);
  expect(res.body).toMatchObject({ code: 'account_banned' });
});

it('refuses login with the end date and accepts it again after the end date passes', async () => {
  const user = await createUser(testApp, { email: 'ana@nortly.dev' });
  await sanction('suspension', user.id);
  const refused = await testApp
    .request()
    .post('/auth/login')
    .send({ email: user.email, password: seedPassword })
    .expect(403);
  expect(refused.body).toMatchObject({ code: 'account_suspended' });
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.accountSanction.updateMany({ data: { endsAt: new Date(Date.now() - 60_000) } }),
    );
  await testApp
    .request()
    .post('/auth/login')
    .send({ email: user.email, password: seedPassword })
    .expect(200);
});

it('keeps answering 401 for a wrong password on a banned account', async () => {
  const user = await createUser(testApp, { email: 'ana@nortly.dev' });
  await sanction('ban', user.id);
  const res = await testApp
    .request()
    .post('/auth/login')
    .send({ email: user.email, password: 'wrong' })
    .expect(401);
  expect(res.body).toMatchObject({ code: 'invalid_credentials' });
});

it('refuses the refresh of a banned account', async () => {
  const user = await createUser(testApp, { email: 'ana@nortly.dev' });
  const agent = await signIn(testApp, user.email);
  await sanction('ban', user.id);
  const refreshed = await agent.post('/auth/refresh').expect(403);
  expect(refreshed.body).toMatchObject({ code: 'account_banned' });
});

it('redirects the oauth callback with the sanction kind', async () => {
  const user = await createUser(testApp, { email: 'ana@nortly.dev' });
  await sanction('suspension', user.id);
  const suspended = await testApp
    .request()
    .get('/auth/oauth/google/callback?code=x&state=y')
    .expect(302);
  expect(suspended.headers['location']).toMatch(/\/entrar\?oauth=suspended$/);
  await testApp.app.get(DatabaseService).transaction((tx) => tx.accountSanction.deleteMany());
  await sanction('ban', user.id);
  const banned = await testApp
    .request()
    .get('/auth/oauth/google/callback?code=x&state=y')
    .expect(302);
  expect(banned.headers['location']).toMatch(/\/entrar\?oauth=banned$/);
});

it('does not touch an account without sanctions', async () => {
  const user = await createUser(testApp, { email: 'ana@nortly.dev' });
  const agent = await signIn(testApp, user.email);
  await agent.get('/auth/me').expect(200);
  await agent.post('/auth/refresh').expect(204);
});
