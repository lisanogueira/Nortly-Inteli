import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { CookieSerializeOptions } from '@fastify/cookie';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { UnauthorizedError, UnprocessableError } from '../../common/app-error';
import { ENV, type Env } from '../../config/env';
import type {
  OAuthAuthorizationAttempt,
  OAuthAuthorizationProvider,
  OAuthFlow,
} from '../interfaces/oauth-authorization';
import type { OAuthProfile, OAuthProviderName } from '../interfaces/oauth-provider';
import { resolveOAuthProfile, type OAuthProviderConfig } from './oauth-profile-resolver';

const stateLifetimeSeconds = 600;
const stateSchema = z.object({
  state: z.string().min(32),
  nonce: z.string().min(32),
  verifier: z.string().min(43),
  provider: z.enum(['google', 'github']),
});

type OAuthEnv = Pick<
  Env,
  | 'AUTH_COOKIE_DOMAIN'
  | 'AUTH_COOKIE_SECURE'
  | 'GOOGLE_CLIENT_ID'
  | 'GOOGLE_CLIENT_SECRET'
  | 'GITHUB_CLIENT_ID'
  | 'GITHUB_CLIENT_SECRET'
>;

type ClientCredentials = Omit<OAuthProviderConfig, 'redirectUri'>;

function randomValue(): string {
  return randomBytes(32).toString('base64url');
}

function pkceChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

function cookiePath(flow: OAuthFlow): string {
  return new URL(flow.redirectUri).pathname.replace(/\/callback$/, '');
}

function failOAuth(): never {
  throw new UnauthorizedError('oauth_failed', 'Social sign in failed');
}

@Injectable()
export class OAuthAuthorization implements OAuthAuthorizationProvider {
  constructor(@Inject(ENV) private readonly env: OAuthEnv) {}

  begin(provider: OAuthProviderName, flow: OAuthFlow): OAuthAuthorizationAttempt {
    const credentials = this.credentials(provider);
    const state = randomValue();
    const nonce = randomValue();
    const verifier = randomValue();
    const authorization = new URL(
      provider === 'google'
        ? 'https://accounts.google.com/o/oauth2/v2/auth'
        : 'https://github.com/login/oauth/authorize',
    );
    authorization.search = new URLSearchParams({
      client_id: credentials.clientId,
      redirect_uri: flow.redirectUri,
      response_type: 'code',
      state,
      scope: provider === 'google' ? 'openid email profile' : 'read:user user:email',
      code_challenge: pkceChallenge(verifier),
      code_challenge_method: 'S256',
      ...(provider === 'google' ? { nonce } : {}),
    }).toString();

    const options = this.cookieOptions(flow, stateLifetimeSeconds);
    const value = Buffer.from(JSON.stringify({ state, nonce, verifier, provider })).toString(
      'base64url',
    );
    return {
      authorizationUrl: authorization.toString(),
      cookie: { name: flow.stateCookieName, value, options },
    };
  }

  async complete(
    provider: OAuthProviderName,
    flow: OAuthFlow,
    code: string | undefined,
    state: string | undefined,
    cookieValue: string | undefined,
  ): Promise<OAuthProfile> {
    if (!code || !state || !cookieValue) return failOAuth();
    const cookie = this.readAttempt(cookieValue);
    if (cookie.provider !== provider || !this.sameState(cookie.state, state)) return failOAuth();
    const config = { ...this.credentials(provider), redirectUri: flow.redirectUri };
    return resolveOAuthProfile(provider, config, code, cookie);
  }

  stateCookieOptions(flow: OAuthFlow): CookieSerializeOptions {
    return this.cookieOptions(flow, 0);
  }

  private cookieOptions(flow: OAuthFlow, maxAge: number): CookieSerializeOptions {
    const options: CookieSerializeOptions = {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.env.AUTH_COOKIE_SECURE,
      path: cookiePath(flow),
      maxAge,
    };
    if (this.env.AUTH_COOKIE_DOMAIN !== undefined) options.domain = this.env.AUTH_COOKIE_DOMAIN;
    return options;
  }

  private readAttempt(value: string): z.output<typeof stateSchema> {
    try {
      const parsed: unknown = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
      const result = stateSchema.safeParse(parsed);
      if (result.success) return result.data;
    } catch {
      return failOAuth();
    }
    return failOAuth();
  }

  private sameState(expected: string, actual: string): boolean {
    const left = Buffer.from(expected);
    const right = Buffer.from(actual);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  private credentials(provider: OAuthProviderName): ClientCredentials {
    if (provider === 'google') {
      if (!this.env.GOOGLE_CLIENT_ID || !this.env.GOOGLE_CLIENT_SECRET) {
        throw new UnprocessableError('oauth_unconfigured', 'Google OAuth is not configured');
      }
      return { clientId: this.env.GOOGLE_CLIENT_ID, clientSecret: this.env.GOOGLE_CLIENT_SECRET };
    }
    if (!this.env.GITHUB_CLIENT_ID || !this.env.GITHUB_CLIENT_SECRET) {
      throw new UnprocessableError('oauth_unconfigured', 'GitHub OAuth is not configured');
    }
    return { clientId: this.env.GITHUB_CLIENT_ID, clientSecret: this.env.GITHUB_CLIENT_SECRET };
  }
}
