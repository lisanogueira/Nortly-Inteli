import { createTestApp, type TestApp } from '../../test/app';
import { FakeMailer } from '../../test/fakes/mailer';
import { issueResetToken } from '../../test/password-reset';
import { createUser, seedPassword, signIn } from '../../test/session';
import { rateLimits } from '../config/rate-limits';
import { MAILER } from '../mail';
import { TOKEN_SIGNER, type TokenSigner } from './interfaces/token-signer';

let testApp: TestApp | undefined;

function app(): TestApp {
  if (!testApp) throw new Error('test app not started');
  return testApp;
}

afterEach(async () => {
  await testApp?.close();
  testApp = undefined;
});

const newPassword = 'nova-senha-1';
const hour = 3_600_000;

function reset(token: string, password: string = newPassword) {
  return app().request().post('/auth/password/reset').send({ token, password });
}

function login(email: string, password: string) {
  return app().request().post('/auth/login').send({ email, password });
}

it('resets the password from the e-mailed link', async () => {
  const mailer = new FakeMailer();
  testApp = await createTestApp({ overrides: [{ provide: MAILER, useValue: mailer }] });
  const user = await createUser(app(), { email: 'ana@nortly.dev' });
  await app().request().post('/auth/password/forgot').send({ email: 'ana@nortly.dev' }).expect(200);
  const token = new URL(
    /https?:\/\/\S+/.exec(mailer.sent[0]?.text ?? '')?.[0] ?? '',
  ).searchParams.get('token');
  expect(token).toBeTruthy();
  await reset(token ?? '').expect(204);
  const rejected = await login(user.email, seedPassword).expect(401);
  expect(rejected.body).toMatchObject({ code: 'invalid_credentials' });
  await login(user.email, newPassword).expect(200);
});

it('ends the sessions opened before the reset', async () => {
  testApp = await createTestApp();
  const user = await createUser(app(), {
    email: 'ana@nortly.dev',
    passwordChangedAt: new Date(Date.now() - 120_000),
  });
  const agent = await signIn(app(), user.email);
  const oldAccess = await app()
    .app.get<TokenSigner>(TOKEN_SIGNER)
    .sign({ sub: user.id, role: 'user' }, 900, new Date(Date.now() - 60_000));
  await app().request().get('/auth/me').set('Cookie', `nortly_access=${oldAccess}`).expect(200);
  await reset(await issueResetToken(app(), user.id)).expect(204);
  await app()
    .request()
    .get('/auth/me')
    .set('Cookie', `nortly_access=${oldAccess}`)
    .expect(401)
    .expect((res) => {
      expect(res.body).toMatchObject({ code: 'unauthenticated' });
    });
  await agent.post('/auth/refresh').expect(401);
  await login(user.email, newPassword).expect(200);
});

it('answers 422 reset_token_invalid for unknown, used and expired tokens', async () => {
  testApp = await createTestApp();
  const user = await createUser(app(), { email: 'ana@nortly.dev' });
  const tokens = [
    'token-que-nao-existe',
    await issueResetToken(app(), user.id, { usedAt: new Date(Date.now() - hour) }),
    await issueResetToken(app(), user.id, { expiresAt: new Date(Date.now() - hour) }),
  ];
  for (const token of tokens) {
    const res = await reset(token).expect(422);
    expect(res.body).toMatchObject({
      code: 'reset_token_invalid',
      message: 'The reset link is invalid or expired',
    });
  }
  await login(user.email, seedPassword).expect(200);
});

it('accepts the same token once when it is used twice in a row', async () => {
  testApp = await createTestApp();
  const user = await createUser(app(), { email: 'ana@nortly.dev' });
  const token = await issueResetToken(app(), user.id);
  await reset(token).expect(204);
  const again = await reset(token, 'outra-senha-2').expect(422);
  expect(again.body).toMatchObject({ code: 'reset_token_invalid' });
  await login(user.email, newPassword).expect(200);
});

it('accepts the same token once when two resets race', async () => {
  testApp = await createTestApp();
  const user = await createUser(app(), { email: 'ana@nortly.dev' });
  const token = await issueResetToken(app(), user.id);
  const responses = await Promise.all([reset(token), reset(token)]);
  expect(responses.map((res) => res.status).sort()).toEqual([204, 422]);
});

it('refuses an older token after a newer one was used', async () => {
  testApp = await createTestApp();
  const user = await createUser(app(), { email: 'ana@nortly.dev' });
  const older = await issueResetToken(app(), user.id);
  const newer = await issueResetToken(app(), user.id);
  await reset(newer).expect(204);
  const res = await reset(older).expect(422);
  expect(res.body).toMatchObject({ code: 'reset_token_invalid' });
});

it('rejects a short password and a missing token with 422 invalid_body', async () => {
  testApp = await createTestApp();
  const user = await createUser(app(), { email: 'ana@nortly.dev' });
  const token = await issueResetToken(app(), user.id);
  const short = await reset(token, '1234567').expect(422);
  expect(short.body).toMatchObject({ code: 'invalid_body' });
  const missing = await app()
    .request()
    .post('/auth/password/reset')
    .send({ password: newPassword })
    .expect(422);
  expect(missing.body).toMatchObject({ code: 'invalid_body' });
  await reset(token).expect(204);
});

it('limits resets per IP', async () => {
  testApp = await createTestApp({ env: { RATE_LIMIT_ENABLED: 'true' } });
  for (let attempt = 0; attempt < rateLimits.passwordReset.max; attempt += 1) {
    await reset('token-que-nao-existe').expect(422);
  }
  const limited = await reset('token-que-nao-existe').expect(429);
  expect(limited.body).toMatchObject({ code: 'rate_limited' });
});
