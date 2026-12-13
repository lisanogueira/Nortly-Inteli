import type { CookieSerializeOptions } from '@fastify/cookie';
import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../../config/env';
import {
  OAUTH_AUTHORIZATION_PROVIDER,
  type OAuthAuthorizationAttempt,
  type OAuthAuthorizationProvider,
  type OAuthFlow,
} from '../interfaces/oauth-authorization';
import type { OAuthProfile, OAuthProviderName } from '../interfaces/oauth-provider';

export const studentStateCookieName = 'nortly_oauth_state';

type StudentOAuthEnv = Pick<Env, 'APP_URL' | 'GOOGLE_REDIRECT_URI' | 'GITHUB_REDIRECT_URI'>;

@Injectable()
export class OAuthAuthorizationUseCase {
  constructor(
    @Inject(OAUTH_AUTHORIZATION_PROVIDER)
    private readonly authorization: OAuthAuthorizationProvider,
    @Inject(ENV) private readonly env: StudentOAuthEnv,
  ) {}

  begin(provider: OAuthProviderName): OAuthAuthorizationAttempt {
    return this.authorization.begin(provider, this.studentFlow(provider));
  }

  complete(
    provider: OAuthProviderName,
    code: string | undefined,
    state: string | undefined,
    cookieValue: string | undefined,
  ): Promise<OAuthProfile> {
    return this.authorization.complete(
      provider,
      this.studentFlow(provider),
      code,
      state,
      cookieValue,
    );
  }

  stateCookieOptions(provider: OAuthProviderName): CookieSerializeOptions {
    return this.authorization.stateCookieOptions(this.studentFlow(provider));
  }

  private studentFlow(provider: OAuthProviderName): OAuthFlow {
    const configured =
      provider === 'google' ? this.env.GOOGLE_REDIRECT_URI : this.env.GITHUB_REDIRECT_URI;
    return {
      redirectUri: configured ?? `${this.env.APP_URL}/api/auth/oauth/${provider}/callback`,
      stateCookieName: studentStateCookieName,
    };
  }
}
