import { createTestApp, type TestApp } from '../../test/app';
import { cookieHeader, parseSetCookie } from '../../test/cookies';
import { createUser, seedPassword, signIn } from '../../test/session';
import { markClosed } from '../../test/social';
import { DatabaseService } from '../database/database.service';
import { userResponseSchema } from './dtos/auth.dto';
import { PurgeRefreshTokensUseCase } from './use-cases/purge-refresh-tokens.use-case';

let testApp: TestApp | undefined;

function app(): TestApp {
  if (!testApp) throw new Error('test app not started');
  return testApp;
}

afterEach(async () => {
  vi.useRealTimers();
  await testApp?.close();
  testApp = undefined;
});

describe('POST /auth/login', () => {
  it('signs in and sets the session cookies', async () => {
    testApp = await createTestApp();
    const user = await createUser(app(), { email: 'ana@nortly.dev' });
    const res = await app()
      .request()
      .post('/auth/login')
      .send({ email: 'ana@nortly.dev', password: seedPassword })
      .expect(200);
    expect(userResponseSchema.parse(res.body).user).toMatchObject({
      id: user.id,
      email: 'ana@nortly.dev',
      provider: 'email',
    });
    const cookies = parseSetCookie(res);
    expect(cookies['nortly_access']).toMatchObject({
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
    });
    expect(cookies['nortly_refresh']).toMatchObject({ httpOnly: true, path: '/auth' });
  });

  it('scopes the refresh cookie to AUTH_REFRESH_COOKIE_PATH', async () => {
    testApp = await createTestApp({ env: { AUTH_REFRESH_COOKIE_PATH: '/api/auth' } });
    await createUser(app(), { email: 'ana@nortly.dev' });
    const res = await app()
      .request()
      .post('/auth/login')
      .send({ email: 'ana@nortly.dev', password: seedPassword })
      .expect(200);
    expect(parseSetCookie(res)['nortly_refresh']).toMatchObject({ path: '/api/auth' });
    expect(parseSetCookie(res)['nortly_access']).toMatchObject({ path: '/' });
  });

  it('finds the account with uppercase letters and spaces in the email', async () => {
    testApp = await createTestApp();
    await createUser(app(), { email: 'ana@nortly.dev' });
    const res = await app()
      .request()
      .post('/auth/login')
      .send({ email: '  ANA@Nortly.dev ', password: seedPassword })
      .expect(200);
    expect(userResponseSchema.parse(res.body).user.email).toBe('ana@nortly.dev');
  });

  it('rejects a wrong password and an unknown email with the same error', async () => {
    testApp = await createTestApp();
    await createUser(app(), { email: 'ana@nortly.dev' });
    const wrong = await app()
      .request()
      .post('/auth/login')
      .send({ email: 'ana@nortly.dev', password: 'wrong' })
      .expect(401);
    const unknown = await app()
      .request()
      .post('/auth/login')
      .send({ email: 'ninguem@nortly.dev', password: seedPassword })
      .expect(401);
    expect(wrong.body).toEqual({
      code: 'invalid_credentials',
      message: 'Invalid email or password',
    });
    expect(unknown.body).toEqual(wrong.body);
  });

  it('rejects an oauth-only account', async () => {
    testApp = await createTestApp();
    await createUser(app(), { email: 'bia@nortly.dev', provider: 'google', passwordHash: null });
    await app()
      .request()
      .post('/auth/login')
      .send({ email: 'bia@nortly.dev', password: seedPassword })
      .expect(401, { code: 'invalid_credentials', message: 'Invalid email or password' });
  });

  it('rejects a malformed email and oversized fields with 422 invalid_body', async () => {
    testApp = await createTestApp();
    for (const body of [
      { email: 'not-an-email', password: 'x' },
      { email: 'ana@nortly.dev', password: 'x'.repeat(2000) },
      { email: `${'a'.repeat(300)}@nortly.dev`, password: 'x' },
    ]) {
      const res = await app().request().post('/auth/login').send(body).expect(422);
      expect(res.body).toMatchObject({ code: 'invalid_body' });
    }
  });

  it('answers a missing body with 422 invalid_body', async () => {
    testApp = await createTestApp();
    const res = await app().request().post('/auth/login').expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_body' });
  });

  it('answers malformed JSON with a 4xx api error', async () => {
    testApp = await createTestApp();
    const res = await app()
      .request()
      .post('/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"broken"');
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
    expect(res.body).toMatchObject({ code: expect.stringMatching(/^http_4\d\d$/) as unknown });
  });
});

describe('GET /auth/me', () => {
  it('answers 401 unauthenticated without a cookie', async () => {
    testApp = await createTestApp();
    await app()
      .request()
      .get('/auth/me')
      .expect(401, { code: 'unauthenticated', message: 'Authentication required' });
  });

  it('returns the signed-in user with the free plan and pending onboarding', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const agent = await signIn(app(), user.email);
    const res = await agent.get('/auth/me').expect(200);
    expect(userResponseSchema.parse(res.body).user).toEqual({
      id: user.id,
      name: 'Ana',
      email: user.email,
      provider: 'email',
      onboardingCompleted: false,
      plan: 'free',
    });
  });

  it('reports a finished onboarding', async () => {
    testApp = await createTestApp();
    const user = await createUser(app(), { onboardingCompletedAt: new Date() });
    const agent = await signIn(app(), user.email);
    const res = await agent.get('/auth/me').expect(200);
    expect(userResponseSchema.parse(res.body).user.onboardingCompleted).toBe(true);
  });

  it('answers 401 when the user of the token no longer exists', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const agent = await signIn(app(), user.email);
    await app()
      .app.get(DatabaseService)
      .transaction((tx) => tx.user.delete({ where: { id: user.id } }));
    await agent.get('/auth/me').expect(401, {
      code: 'unauthenticated',
      message: 'Authentication required',
    });
  });
});

describe('POST /auth/refresh', () => {
  it('answers 401 refresh_token_missing without a cookie', async () => {
    testApp = await createTestApp();
    const res = await app().request().post('/auth/refresh').expect(401);
    expect(res.body).toMatchObject({ code: 'refresh_token_missing' });
  });

  it('answers 401 refresh_token_invalid for an unknown token', async () => {
    testApp = await createTestApp();
    const res = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', 'nortly_refresh=unknown')
      .expect(401);
    expect(res.body).toMatchObject({ code: 'refresh_token_invalid' });
  });

  it('rotates the refresh token and keeps the session alive', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const login = await app()
      .request()
      .post('/auth/login')
      .send({ email: user.email, password: seedPassword })
      .expect(200);
    const refreshed = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', cookieHeader(login))
      .expect(204);
    const cookies = parseSetCookie(refreshed);
    expect(cookies['nortly_refresh']?.value).not.toBe(
      parseSetCookie(login)['nortly_refresh']?.value,
    );
    await app().request().get('/auth/me').set('Cookie', cookieHeader(refreshed)).expect(200);
  });

  it('refuses to refresh a closed account and revokes its family', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const login = await app()
      .request()
      .post('/auth/login')
      .send({ email: user.email, password: seedPassword })
      .expect(200);
    await markClosed(app(), user.id);
    const res = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', cookieHeader(login))
      .expect(401);
    expect(res.body).toMatchObject({ code: 'refresh_token_invalid' });
    await app().request().post('/auth/refresh').set('Cookie', cookieHeader(login)).expect(401);
  });

  it('revokes the family when a rotated token is replayed after the reuse window', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const login = await app()
      .request()
      .post('/auth/login')
      .send({ email: user.email, password: seedPassword })
      .expect(200);
    const refreshed = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', cookieHeader(login))
      .expect(204);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 31_000);
    const replay = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', cookieHeader(login))
      .expect(401);
    expect(replay.body).toMatchObject({ code: 'refresh_token_reused' });
    await app().request().post('/auth/refresh').set('Cookie', cookieHeader(refreshed)).expect(401);
  });
});

describe('POST /auth/refresh failures', () => {
  it('clears both cookies when the refresh is rejected', async () => {
    testApp = await createTestApp();
    const res = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', 'nortly_refresh=unknown')
      .expect(401);
    expect(parseSetCookie(res)['nortly_access']).toMatchObject({ value: '', maxAge: 0 });
    expect(parseSetCookie(res)['nortly_refresh']).toMatchObject({ value: '', maxAge: 0 });
  });

  it('answers refresh_token_expired for an expired token', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const login = await app()
      .request()
      .post('/auth/login')
      .send({ email: user.email, password: seedPassword })
      .expect(200);
    await app()
      .app.get(DatabaseService)
      .transaction((tx) =>
        tx.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } }),
      );
    const res = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', cookieHeader(login))
      .expect(401);
    expect(res.body).toMatchObject({ code: 'refresh_token_expired' });
  });

  it('serves two concurrent refreshes with the same cookie', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const login = await app()
      .request()
      .post('/auth/login')
      .send({ email: user.email, password: seedPassword })
      .expect(200);
    const cookie = cookieHeader(login);
    const [first, second] = await Promise.all([
      app().request().post('/auth/refresh').set('Cookie', cookie),
      app().request().post('/auth/refresh').set('Cookie', cookie),
    ]);
    expect(first.status).toBe(204);
    expect(second.status).toBe(204);
    expect(parseSetCookie(first)['nortly_refresh']?.value).not.toBe(
      parseSetCookie(second)['nortly_refresh']?.value,
    );
    await app().request().get('/auth/me').set('Cookie', cookieHeader(first)).expect(200);
    await app().request().get('/auth/me').set('Cookie', cookieHeader(second)).expect(200);
  });
});

describe('POST /auth/logout', () => {
  it('clears the cookies and revokes the refresh token', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const login = await app()
      .request()
      .post('/auth/login')
      .send({ email: user.email, password: seedPassword })
      .expect(200);
    const out = await app()
      .request()
      .post('/auth/logout')
      .set('Cookie', cookieHeader(login))
      .expect(200, { ok: true });
    expect(parseSetCookie(out)['nortly_access']).toMatchObject({ value: '', maxAge: 0 });
    expect(parseSetCookie(out)['nortly_refresh']).toMatchObject({ value: '', maxAge: 0 });
    const replay = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', cookieHeader(login))
      .expect(401);
    expect(replay.body).toMatchObject({ code: 'refresh_token_reused' });
  });

  it('is idempotent without a session', async () => {
    testApp = await createTestApp();
    await app().request().post('/auth/logout').expect(200, { ok: true });
  });
});

describe('POST /auth/oauth/:provider', () => {
  it('no longer exists, so nobody signs in without the provider', async () => {
    testApp = await createTestApp();
    await createUser(app(), { email: 'ana@nortly.dev', name: 'Ana' });
    for (const provider of ['google', 'github']) {
      await app()
        .request()
        .post(`/auth/oauth/${provider}`)
        .send({ email: 'ana@nortly.dev' })
        .expect(404);
    }
  });
});

describe('POST /auth/password/forgot', () => {
  async function resetTokenCount(): Promise<number> {
    return app()
      .app.get(DatabaseService)
      .transaction((tx) => tx.passwordResetToken.count());
  }

  it('answers 200 ok and stores a token for an email account', async () => {
    testApp = await createTestApp();
    await createUser(app(), { email: 'ana@nortly.dev' });
    await app()
      .request()
      .post('/auth/password/forgot')
      .send({ email: 'ana@nortly.dev' })
      .expect(200, { ok: true });
    expect(await resetTokenCount()).toBe(1);
  });

  it('answers the same 200 ok without storing anything for an unknown email', async () => {
    testApp = await createTestApp();
    await app()
      .request()
      .post('/auth/password/forgot')
      .send({ email: 'ninguem@nortly.dev' })
      .expect(200, { ok: true });
    expect(await resetTokenCount()).toBe(0);
  });

  it('answers the same 200 ok without storing anything for an oauth-only account', async () => {
    testApp = await createTestApp();
    await createUser(app(), { email: 'bia@nortly.dev', provider: 'google', passwordHash: null });
    await app()
      .request()
      .post('/auth/password/forgot')
      .send({ email: 'bia@nortly.dev' })
      .expect(200, { ok: true });
    expect(await resetTokenCount()).toBe(0);
  });

  it('finds the account with uppercase letters and spaces in the email', async () => {
    testApp = await createTestApp();
    await createUser(app(), { email: 'ana@nortly.dev' });
    await app()
      .request()
      .post('/auth/password/forgot')
      .send({ email: '  ANA@Nortly.dev ' })
      .expect(200, { ok: true });
    expect(await resetTokenCount()).toBe(1);
  });

  it('rejects a body without email with 422 invalid_body', async () => {
    testApp = await createTestApp();
    const res = await app().request().post('/auth/password/forgot').send({}).expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_body' });
  });
});

describe('refresh token purge', () => {
  async function login(email: string) {
    return app().request().post('/auth/login').send({ email, password: seedPassword }).expect(200);
  }

  it('purges expired refresh tokens and keeps the live ones', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const first = await login(user.email);
    const second = await login(user.email);
    await app()
      .app.get(DatabaseService)
      .transaction(async (tx) => {
        const oldest = await tx.refreshToken.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
        await tx.refreshToken.update({
          where: { id: oldest.id },
          data: { expiresAt: new Date(Date.now() - 60_000) },
        });
      });
    await expect(app().app.get(PurgeRefreshTokensUseCase).execute(new Date())).resolves.toBe(1);
    await app().request().post('/auth/refresh').set('Cookie', cookieHeader(second)).expect(204);
    await app().request().post('/auth/refresh').set('Cookie', cookieHeader(first)).expect(401);
  });

  it('still detects reuse after a purge', async () => {
    testApp = await createTestApp();
    const user = await createUser(app());
    const first = await login(user.email);
    await app().request().post('/auth/refresh').set('Cookie', cookieHeader(first)).expect(204);
    await app()
      .app.get(DatabaseService)
      .transaction((tx) =>
        tx.refreshToken.updateMany({
          where: { rotatedAt: { not: null } },
          data: { rotatedAt: new Date(Date.now() - 60_000) },
        }),
      );
    await app().app.get(PurgeRefreshTokensUseCase).execute(new Date());
    const replay = await app()
      .request()
      .post('/auth/refresh')
      .set('Cookie', cookieHeader(first))
      .expect(401);
    expect(replay.body).toMatchObject({ code: 'refresh_token_reused' });
  });
});
