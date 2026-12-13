import type { CookieSerializeOptions } from '@fastify/cookie';
import {
  accessCookieName,
  accessCookieOptions,
  clearSessionCookies,
  cookieOptions,
  refreshCookieName,
  refreshCookieOptions,
  setSessionCookies,
  type CookieEnv,
} from './cookies';

const cookieEnv: CookieEnv = {
  ACCESS_TOKEN_TTL_SECONDS: 900,
  REFRESH_TOKEN_TTL_DAYS: 30,
  AUTH_COOKIE_SECURE: false,
  AUTH_COOKIE_DOMAIN: undefined,
  AUTH_REFRESH_COOKIE_PATH: '/auth',
};

interface SetCookieCall {
  name: string;
  value: string;
  options: CookieSerializeOptions;
}

function recordingReply() {
  const calls: SetCookieCall[] = [];
  return {
    calls,
    setCookie(name: string, value: string, options: CookieSerializeOptions) {
      calls.push({ name, value, options });
    },
  };
}

it('builds httpOnly lax options without a domain when none is configured', () => {
  const options = cookieOptions(cookieEnv, '/', 900);
  expect(options).toEqual({
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: 900,
  });
  expect('domain' in options).toBe(false);
});

it('includes the domain and secure flag when configured', () => {
  const options = cookieOptions(
    { ...cookieEnv, AUTH_COOKIE_DOMAIN: '.nortly.dev', AUTH_COOKIE_SECURE: true },
    '/',
    900,
  );
  expect(options).toMatchObject({ domain: '.nortly.dev', secure: true });
});

it('gives the access cookie the access TTL on /', () => {
  expect(accessCookieOptions(cookieEnv)).toMatchObject({ path: '/', maxAge: 900 });
});

it('scopes the refresh cookie to /auth and its lifetime to days', () => {
  expect(refreshCookieOptions(cookieEnv)).toMatchObject({ path: '/auth', maxAge: 30 * 86400 });
});

it('uses AUTH_REFRESH_COOKIE_PATH for the refresh cookie', () => {
  const reply = recordingReply();
  setSessionCookies(
    reply,
    { ...cookieEnv, AUTH_REFRESH_COOKIE_PATH: '/api/auth' },
    { access: 'a', refresh: 'r' },
  );
  expect(reply.calls).toEqual([
    {
      name: 'nortly_access',
      value: 'a',
      options: expect.objectContaining({ path: '/', httpOnly: true, sameSite: 'lax' }) as unknown,
    },
    {
      name: 'nortly_refresh',
      value: 'r',
      options: expect.objectContaining({ path: '/api/auth', httpOnly: true }) as unknown,
    },
  ]);
  expect(accessCookieName).toBe('nortly_access');
  expect(refreshCookieName).toBe('nortly_refresh');
});

it('clears both cookies with Max-Age 0 on their own paths', () => {
  const reply = recordingReply();
  clearSessionCookies(reply, { ...cookieEnv, AUTH_REFRESH_COOKIE_PATH: '/api/auth' });
  expect(reply.calls).toEqual([
    { name: 'nortly_access', value: '', options: cookieOptions(cookieEnv, '/', 0) },
    { name: 'nortly_refresh', value: '', options: cookieOptions(cookieEnv, '/api/auth', 0) },
  ]);
});
