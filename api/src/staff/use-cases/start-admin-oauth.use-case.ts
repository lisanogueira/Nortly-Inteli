import type { CookieSerializeOptions } from '@fastify/cookie';
import { Inject, Injectable } from '@nestjs/common';
import {
  OAUTH_AUTHORIZATION_PROVIDER,
  type OAuthAuthorizationAttempt,
  type OAuthAuthorizationProvider,
} from '../../auth';
import { CLOCK, type Clock } from '../../common/clock';
import { ENV } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import { adminOAuthFlow, type AdminOAuthEnv } from '../admin-oauth-flow';
import { adminInviteCookieName } from '../cookies';
import { StaffInvites } from '../staff-invites';

export interface AdminInviteAttempt {
  attempt: OAuthAuthorizationAttempt;
  inviteCookie: { name: string; value: string; options: CookieSerializeOptions };
}

const inviteCookieSeconds = 600;

@Injectable()
export class StartAdminOAuthUseCase {
  constructor(
    @Inject(OAUTH_AUTHORIZATION_PROVIDER)
    private readonly authorization: OAuthAuthorizationProvider,
    @Inject(ENV) private readonly env: AdminOAuthEnv,
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffInvites) private readonly invites: Pick<StaffInvites, 'requireAcceptable'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(): OAuthAuthorizationAttempt {
    return this.authorization.begin('google', adminOAuthFlow(this.env));
  }

  async executeWithInvite(inviteToken: string): Promise<AdminInviteAttempt> {
    const at = this.clock.now();
    await this.database.transaction((tx) => this.invites.requireAcceptable(tx, inviteToken, at));
    const flow = adminOAuthFlow(this.env);
    return {
      attempt: this.authorization.begin('google', flow),
      inviteCookie: {
        name: adminInviteCookieName,
        value: inviteToken,
        options: { ...this.authorization.stateCookieOptions(flow), maxAge: inviteCookieSeconds },
      },
    };
  }

  inviteCookieClearOptions(): CookieSerializeOptions {
    return this.authorization.stateCookieOptions(adminOAuthFlow(this.env));
  }
}
