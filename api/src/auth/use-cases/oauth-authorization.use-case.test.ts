import type { CookieSerializeOptions } from '@fastify/cookie';
import type {
  OAuthAuthorizationAttempt,
  OAuthAuthorizationProvider,
  OAuthFlow,
} from '../interfaces/oauth-authorization';
import type { OAuthProfile, OAuthProviderName } from '../interfaces/oauth-provider';
import { OAuthAuthorizationUseCase } from './oauth-authorization.use-case';

class RecordingAuthorization implements OAuthAuthorizationProvider {
  readonly calls: unknown[][] = [];

  begin(provider: OAuthProviderName, flow: OAuthFlow): OAuthAuthorizationAttempt {
    this.calls.push(['begin', provider, flow]);
    return {
      authorizationUrl: `https://${provider}.example/authorize`,
      cookie: { name: flow.stateCookieName, value: 'state-value', options: { path: '/auth' } },
    };
  }

  complete(
    provider: OAuthProviderName,
    flow: OAuthFlow,
    code: string | undefined,
    state: string | undefined,
    cookieValue: string | undefined,
  ): Promise<OAuthProfile> {
    this.calls.push(['complete', provider, flow, code, state, cookieValue]);
    return Promise.resolve({ subject: 'sub-1', email: 'ana@nortly.dev', name: 'Ana' });
  }

  stateCookieOptions(flow: OAuthFlow): CookieSerializeOptions {
    this.calls.push(['stateCookieOptions', flow]);
    return { path: new URL(flow.redirectUri).pathname };
  }
}

const env = {
  APP_URL: 'http://127.0.0.1:5180',
  GOOGLE_REDIRECT_URI: undefined,
  GITHUB_REDIRECT_URI: 'https://nortly.dev/api/auth/oauth/github/callback',
};

function flow(redirectUri: string): OAuthFlow {
  return { redirectUri, stateCookieName: 'nortly_oauth_state' };
}

const googleFlow = flow('http://127.0.0.1:5180/api/auth/oauth/google/callback');
const githubFlow = flow('https://nortly.dev/api/auth/oauth/github/callback');

function setup() {
  const authorization = new RecordingAuthorization();
  return { authorization, useCase: new OAuthAuthorizationUseCase(authorization, env) };
}

it('begins the authorization with the requested provider and the student flow', () => {
  const { authorization, useCase } = setup();

  const attempt = useCase.begin('github');
  expect(attempt.authorizationUrl).toBe('https://github.example/authorize');
  expect(attempt.cookie.name).toBe('nortly_oauth_state');
  expect(authorization.calls).toEqual([['begin', 'github', githubFlow]]);
});

it('completes the authorization with the callback values', async () => {
  const { authorization, useCase } = setup();

  await expect(useCase.complete('google', 'code-1', 'state-1', 'cookie-1')).resolves.toEqual({
    subject: 'sub-1',
    email: 'ana@nortly.dev',
    name: 'Ana',
  });
  expect(authorization.calls).toEqual([
    ['complete', 'google', googleFlow, 'code-1', 'state-1', 'cookie-1'],
  ]);
});

it('returns the state cookie options of the provider', () => {
  const { authorization, useCase } = setup();

  expect(useCase.stateCookieOptions('google')).toEqual({
    path: '/api/auth/oauth/google/callback',
  });
  expect(authorization.calls).toEqual([['stateCookieOptions', googleFlow]]);
});
