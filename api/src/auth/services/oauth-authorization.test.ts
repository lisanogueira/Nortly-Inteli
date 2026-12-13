import type { OAuthFlow } from '../interfaces/oauth-authorization';
import { OAuthAuthorization } from './oauth-authorization';

type OAuthEnv = ConstructorParameters<typeof OAuthAuthorization>[0];

const env: OAuthEnv = {
  AUTH_COOKIE_DOMAIN: undefined,
  AUTH_COOKIE_SECURE: false,
  GOOGLE_CLIENT_ID: 'google-id',
  GOOGLE_CLIENT_SECRET: 'google-secret',
  GITHUB_CLIENT_ID: 'github-id',
  GITHUB_CLIENT_SECRET: 'github-secret',
};

const studentGoogle: OAuthFlow = {
  redirectUri: 'http://127.0.0.1:5180/api/auth/oauth/google/callback',
  stateCookieName: 'nortly_oauth_state',
};

const adminGoogle: OAuthFlow = {
  redirectUri: 'http://127.0.0.1:5174/api/admin/auth/google/callback',
  stateCookieName: 'nortly_admin_oauth',
};

function authorization(overrides: Partial<OAuthEnv> = {}) {
  return new OAuthAuthorization({ ...env, ...overrides });
}

it('begins the student flow with the student cookie and callback path', () => {
  const attempt = authorization().begin('google', studentGoogle);
  const url = new URL(attempt.authorizationUrl);
  expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
  expect(url.searchParams.get('redirect_uri')).toBe(studentGoogle.redirectUri);
  expect(url.searchParams.get('client_id')).toBe('google-id');
  expect(url.searchParams.get('nonce')).toMatch(/.{32,}/);
  expect(attempt.cookie.name).toBe('nortly_oauth_state');
  expect(attempt.cookie.options).toEqual({
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/api/auth/oauth/google',
    maxAge: 600,
  });
});

it('uses another state cookie and path for a flow with another redirect', () => {
  const attempt = authorization().begin('google', adminGoogle);
  const url = new URL(attempt.authorizationUrl);
  expect(url.searchParams.get('redirect_uri')).toBe(adminGoogle.redirectUri);
  expect(attempt.cookie.name).toBe('nortly_admin_oauth');
  expect(attempt.cookie.options.path).toBe('/api/admin/auth/google');
  expect(authorization().stateCookieOptions(adminGoogle)).toMatchObject({
    path: '/api/admin/auth/google',
    maxAge: 0,
  });
  expect(authorization().stateCookieOptions(studentGoogle)).toMatchObject({
    path: '/api/auth/oauth/google',
    maxAge: 0,
  });
});

it('begins GitHub without a nonce and sets the cookie domain when configured', () => {
  const flow = {
    redirectUri: 'https://nortly.dev/api/auth/oauth/github/callback',
    stateCookieName: 'nortly_oauth_state',
  };
  const attempt = authorization({ AUTH_COOKIE_DOMAIN: 'nortly.dev' }).begin('github', flow);
  const url = new URL(attempt.authorizationUrl);
  expect(url.host).toBe('github.com');
  expect(url.searchParams.has('nonce')).toBe(false);
  expect(attempt.cookie.options).toMatchObject({
    domain: 'nortly.dev',
    path: '/api/auth/oauth/github',
  });
  expect(authorization({ AUTH_COOKIE_DOMAIN: 'nortly.dev' }).stateCookieOptions(flow).domain).toBe(
    'nortly.dev',
  );
});

it('refuses an unconfigured provider', () => {
  expect(() => authorization({ GOOGLE_CLIENT_ID: undefined }).begin('google', adminGoogle)).toThrow(
    expect.objectContaining({ code: 'oauth_unconfigured' }),
  );
  expect(() =>
    authorization({ GITHUB_CLIENT_SECRET: undefined }).begin('github', studentGoogle),
  ).toThrow(expect.objectContaining({ code: 'oauth_unconfigured' }));
});

it('refuses a callback without code, state or cookie', async () => {
  const subject = authorization();
  const { cookie } = subject.begin('google', adminGoogle);
  for (const [code, state, value] of [
    [undefined, 's', cookie.value],
    ['c', undefined, cookie.value],
    ['c', 's', undefined],
  ] as const) {
    await expect(subject.complete('google', adminGoogle, code, state, value)).rejects.toMatchObject(
      { code: 'oauth_failed' },
    );
  }
});

it('refuses a callback whose state or provider does not match the cookie', async () => {
  const subject = authorization();
  const { authorizationUrl, cookie } = subject.begin('google', adminGoogle);
  const state = new URL(authorizationUrl).searchParams.get('state') ?? '';
  await expect(
    subject.complete('google', adminGoogle, 'code', 'wrong-state', cookie.value),
  ).rejects.toMatchObject({ code: 'oauth_failed' });
  await expect(
    subject.complete('github', adminGoogle, 'code', state, cookie.value),
  ).rejects.toMatchObject({ code: 'oauth_failed' });
  await expect(
    subject.complete('google', adminGoogle, 'code', state, 'not-base64-json'),
  ).rejects.toMatchObject({ code: 'oauth_failed' });
});
