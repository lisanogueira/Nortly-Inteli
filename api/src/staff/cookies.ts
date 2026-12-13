import type { CookieSerializeOptions } from '@fastify/cookie';
import type { CookieReply } from '../auth';
import type { Env } from '../config/env';
import { productRules } from '../config/product-rules';

export const adminSessionCookieName = 'nortly_admin_session';

export const adminOAuthStateCookieName = 'nortly_admin_oauth';

export const adminInviteCookieName = 'nortly_admin_invite';

const secondsPerHour = 3600;

export type AdminCookieEnv = Pick<
  Env,
  'AUTH_COOKIE_SECURE' | 'AUTH_COOKIE_DOMAIN' | 'ADMIN_COOKIE_PATH'
>;

export function adminSessionCookieOptions(
  env: AdminCookieEnv,
  maxAgeSeconds: number,
): CookieSerializeOptions {
  const options: CookieSerializeOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: env.AUTH_COOKIE_SECURE,
    path: env.ADMIN_COOKIE_PATH,
    maxAge: maxAgeSeconds,
  };
  if (env.AUTH_COOKIE_DOMAIN !== undefined) options.domain = env.AUTH_COOKIE_DOMAIN;
  return options;
}

export function setAdminSessionCookie(
  reply: CookieReply,
  env: AdminCookieEnv,
  token: string,
): void {
  reply.setCookie(
    adminSessionCookieName,
    token,
    adminSessionCookieOptions(env, productRules.adminAbsoluteHours * secondsPerHour),
  );
}

export function clearAdminSessionCookie(reply: CookieReply, env: AdminCookieEnv): void {
  reply.setCookie(adminSessionCookieName, '', adminSessionCookieOptions(env, 0));
}
