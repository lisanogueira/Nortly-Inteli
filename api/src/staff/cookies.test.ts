import type { CookieSerializeOptions } from '@fastify/cookie';
import { adminSessionCookieName, clearAdminSessionCookie, setAdminSessionCookie } from './cookies';

function recorder() {
  const calls: [string, string, CookieSerializeOptions][] = [];
  return {
    calls,
    setCookie: (name: string, value: string, options: CookieSerializeOptions) => {
      calls.push([name, value, options]);
    },
  };
}

const env = {
  AUTH_COOKIE_SECURE: true,
  AUTH_COOKIE_DOMAIN: undefined,
  ADMIN_COOKIE_PATH: '/admin',
};

it('sets a strict http-only cookie scoped to the admin path for 8 hours', () => {
  const reply = recorder();
  setAdminSessionCookie(reply, env, 'token-1');
  expect(reply.calls).toEqual([
    [
      adminSessionCookieName,
      'token-1',
      { httpOnly: true, sameSite: 'strict', secure: true, path: '/admin', maxAge: 8 * 3600 },
    ],
  ]);
});

it('clears the cookie on the same path and domain', () => {
  const reply = recorder();
  clearAdminSessionCookie(reply, {
    AUTH_COOKIE_SECURE: false,
    AUTH_COOKIE_DOMAIN: 'nortly.com.br',
    ADMIN_COOKIE_PATH: '/api/admin',
  });
  expect(reply.calls).toEqual([
    [
      'nortly_admin_session',
      '',
      {
        httpOnly: true,
        sameSite: 'strict',
        secure: false,
        path: '/api/admin',
        maxAge: 0,
        domain: 'nortly.com.br',
      },
    ],
  ]);
});
