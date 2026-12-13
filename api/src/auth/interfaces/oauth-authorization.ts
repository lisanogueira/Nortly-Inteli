import type { CookieSerializeOptions } from '@fastify/cookie';
import type { OAuthProfile, OAuthProviderName } from './oauth-provider';

export interface OAuthFlow {
  redirectUri: string;
  stateCookieName: string;
}

export interface OAuthAuthorizationAttempt {
  authorizationUrl: string;
  cookie: { name: string; value: string; options: CookieSerializeOptions };
}

export interface OAuthAuthorizationProvider {
  begin(provider: OAuthProviderName, flow: OAuthFlow): OAuthAuthorizationAttempt;
  complete(
    provider: OAuthProviderName,
    flow: OAuthFlow,
    code: string | undefined,
    state: string | undefined,
    cookieValue: string | undefined,
  ): Promise<OAuthProfile>;
  stateCookieOptions(flow: OAuthFlow): CookieSerializeOptions;
}

export const OAUTH_AUTHORIZATION_PROVIDER = Symbol('OAUTH_AUTHORIZATION_PROVIDER');
