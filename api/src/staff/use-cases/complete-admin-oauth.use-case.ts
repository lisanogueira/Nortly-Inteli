import type { CookieSerializeOptions } from '@fastify/cookie';
import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../../audit';
import {
  OAUTH_AUTHORIZATION_PROVIDER,
  type OAuthAuthorizationProvider,
  type OAuthProfile,
} from '../../auth';
import { UnauthorizedError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { normalizeEmail } from '../../common/email';
import { ENV } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import { adminOAuthFlow, type AdminOAuthEnv } from '../admin-oauth-flow';
import {
  STAFF_MEMBER_REPOSITORY,
  type StaffMemberRecord,
  type StaffMemberRepository,
} from '../interfaces/staff-member.repository';
import { StaffInvites } from '../staff-invites';
import { StaffSessions } from '../staff-sessions';

export interface CompleteAdminOAuthInput {
  code: string | undefined;
  state: string | undefined;
  cookieValue: string | undefined;
  providerError: string | null;
  requestId: string | null;
  inviteToken?: string | undefined;
}

export interface AdminSignIn {
  token: string;
}

function denyAccess(): never {
  throw new UnauthorizedError('admin_access_denied', 'Admin access denied');
}

@Injectable()
export class CompleteAdminOAuthUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(OAUTH_AUTHORIZATION_PROVIDER)
    private readonly authorization: OAuthAuthorizationProvider,
    @Inject(STAFF_MEMBER_REPOSITORY) private readonly members: StaffMemberRepository,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(ENV) private readonly env: AdminOAuthEnv,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(StaffInvites) private readonly invites: Pick<StaffInvites, 'accept'>,
  ) {}

  async execute(input: CompleteAdminOAuthInput): Promise<AdminSignIn> {
    if (input.providerError !== null) denyAccess();
    const profile = await this.authorization.complete(
      'google',
      adminOAuthFlow(this.env),
      input.code,
      input.state,
      input.cookieValue,
    );
    const at = this.clock.now();
    return this.database.transaction(async (tx) => {
      const member = input.inviteToken
        ? await this.acceptInvite(tx, input.inviteToken, profile, at)
        : await this.resolveMember(tx, profile);
      const { token } = await this.sessions.open(tx, { memberId: member.id, at });
      await this.audit.record(tx, {
        actorId: member.id,
        actorRole: member.role,
        action: 'staff.signed_in',
        targetType: 'staff_member',
        targetId: member.id,
        requestId: input.requestId,
        at,
      });
      return { token };
    });
  }

  stateCookieOptions(): CookieSerializeOptions {
    return this.authorization.stateCookieOptions(adminOAuthFlow(this.env));
  }

  private async acceptInvite(
    tx: Tx,
    inviteToken: string,
    profile: OAuthProfile,
    at: Date,
  ): Promise<StaffMemberRecord> {
    const member = await this.invites.accept(tx, inviteToken, profile, at);
    await this.audit.record(tx, {
      actorId: member.id,
      actorRole: member.role,
      action: 'team.invite_accepted',
      targetType: 'staff_member',
      targetId: member.id,
      after: { role: member.role },
      requestId: null,
      at,
    });
    return member;
  }

  private async resolveMember(tx: Tx, profile: OAuthProfile): Promise<StaffMemberRecord> {
    const bound = await this.members.findByGoogleSubject(tx, profile.subject);
    if (bound) return bound.status === 'active' ? bound : denyAccess();
    const byEmail = await this.members.findByEmail(tx, normalizeEmail(profile.email));
    if (byEmail?.status !== 'active' || byEmail.googleSubject !== null) denyAccess();
    const claimed = await this.members.bindGoogleSubject(tx, byEmail.id, profile.subject);
    if (!claimed) denyAccess();
    return { ...byEmail, googleSubject: profile.subject };
  }
}
