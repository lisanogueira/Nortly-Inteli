import type { CookieSerializeOptions } from '@fastify/cookie';
import type { Env } from '../config/env';

export const accessCookieName = 'nortly_access';
export const refreshCookieName = 'nortly_refresh';

const accessCookiePath = '/';
const secondsPerDay = 86_400;

export type CookieScopeEnv = Pick<Env, 'AUTH_COOKIE_SECURE' | 'AUTH_COOKIE_DOMAIN'>;

export type CookieEnv = CookieScopeEnv &
  Pick<Env, 'ACCESS_TOKEN_TTL_SECONDS' | 'REFRESH_TOKEN_TTL_DAYS' | 'AUTH_REFRESH_COOKIE_PATH'>;

export interface CookieReply {
  setCookie(name: string, value: string, options: CookieSerializeOptions): unknown;
}

export interface SessionCookies {
  access: string;
  refresh: string;
}

export function cookieOptions(
  env: CookieScopeEnv,
  path: string,
  maxAgeSeconds: number,
): CookieSerializeOptions {
  const options: CookieSerializeOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.AUTH_COOKIE_SECURE,
    path,
    maxAge: maxAgeSeconds,
  };
  if (env.AUTH_COOKIE_DOMAIN !== undefined) options.domain = env.AUTH_COOKIE_DOMAIN;
  return options;
}

export function accessCookieOptions(env: CookieEnv): CookieSerializeOptions {
  return cookieOptions(env, accessCookiePath, env.ACCESS_TOKEN_TTL_SECONDS);
}

export function refreshCookieOptions(env: CookieEnv): CookieSerializeOptions {
  return cookieOptions(
    env,
    env.AUTH_REFRESH_COOKIE_PATH,
    env.REFRESH_TOKEN_TTL_DAYS * secondsPerDay,
  );
}

export function setSessionCookies(
  reply: CookieReply,
  env: CookieEnv,
  cookies: SessionCookies,
): void {
  reply.setCookie(accessCookieName, cookies.access, accessCookieOptions(env));
  reply.setCookie(refreshCookieName, cookies.refresh, refreshCookieOptions(env));
}

export function clearSessionCookies(reply: CookieReply, env: CookieEnv): void {
  reply.setCookie(accessCookieName, '', cookieOptions(env, accessCookiePath, 0));
  reply.setCookie(refreshCookieName, '', cookieOptions(env, env.AUTH_REFRESH_COOKIE_PATH, 0));
}
