import type { CookieSerializeOptions } from '@fastify/cookie';
import type {
  OAuthAuthorizationAttempt,
  OAuthAuthorizationProvider,
  OAuthFlow,
} from '../../src/auth/interfaces/oauth-authorization';
import type { OAuthProfile, OAuthProviderName } from '../../src/auth/interfaces/oauth-provider';
import { UnauthorizedError } from '../../src/common/app-error';

export const fakeOAuthState = 'fake-oauth-state';

function stateCookiePath(flow: OAuthFlow): string {
  return new URL(flow.redirectUri).pathname.replace(/\/callback$/, '');
}

export class FakeOAuthAuthorization implements OAuthAuthorizationProvider {
  readonly flows: OAuthFlow[] = [];
  readonly providers: OAuthProviderName[] = [];
  profile: OAuthProfile | null = null;

  begin(provider: OAuthProviderName, flow: OAuthFlow): OAuthAuthorizationAttempt {
    this.providers.push(provider);
    this.flows.push(flow);
    const authorization = new URL('https://accounts.google.test/authorize');
    authorization.searchParams.set('redirect_uri', flow.redirectUri);
    authorization.searchParams.set('state', fakeOAuthState);
    return {
      authorizationUrl: authorization.toString(),
      cookie: {
        name: flow.stateCookieName,
        value: fakeOAuthState,
        options: { ...this.stateCookieOptions(flow), maxAge: 600 },
      },
    };
  }

  complete(
    provider: OAuthProviderName,
    flow: OAuthFlow,
    code: string | undefined,
    state: string | undefined,
    cookieValue: string | undefined,
  ): Promise<OAuthProfile> {
    this.providers.push(provider);
    this.flows.push(flow);
    const valid = code !== undefined && state === fakeOAuthState && cookieValue === fakeOAuthState;
    if (!valid || this.profile === null) {
      return Promise.reject(new UnauthorizedError('oauth_failed', 'Social sign in failed'));
    }
    return Promise.resolve({ ...this.profile });
  }

  stateCookieOptions(flow: OAuthFlow): CookieSerializeOptions {
    return { httpOnly: true, sameSite: 'lax', path: stateCookiePath(flow), maxAge: 0 };
  }
}
