import type { OAuthFlow } from '../auth';
import type { Env } from '../config/env';
import { adminOAuthStateCookieName } from './cookies';

export type AdminOAuthEnv = Pick<Env, 'ADMIN_URL' | 'ADMIN_GOOGLE_REDIRECT_URI'>;

export function adminOAuthFlow(env: AdminOAuthEnv): OAuthFlow {
  return {
    redirectUri: env.ADMIN_GOOGLE_REDIRECT_URI ?? `${env.ADMIN_URL}/api/admin/auth/google/callback`,
    stateCookieName: adminOAuthStateCookieName,
  };
}
