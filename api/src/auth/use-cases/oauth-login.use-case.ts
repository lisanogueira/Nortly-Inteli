import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { retryOnUniqueViolation } from '../../database/retry-unique-violation';
import { AccessCache } from '../access-cache';
import { toUser } from '../domain/user-view';
import type { OAuthProfile, OAuthProviderName } from '../interfaces/oauth-provider';
import { PLAN_TIER_READER, type PlanTierReader } from '../interfaces/plan-tier-reader';
import { OAuthAccounts } from '../oauth-accounts';
import { SessionIssuer, type SignedInSession } from '../session-issuer';

interface SignIn {
  session: SignedInSession;
  credentialsRevoked: boolean;
}

@Injectable()
export class OAuthLoginUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(OAuthAccounts) private readonly accounts: OAuthAccounts,
    @Inject(PLAN_TIER_READER) private readonly planTiers: PlanTierReader,
    @Inject(SessionIssuer) private readonly sessions: SessionIssuer,
    @Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>,
  ) {}

  async executeProfile(
    provider: OAuthProviderName,
    profile: OAuthProfile,
  ): Promise<SignedInSession> {
    const { session, credentialsRevoked } = await retryOnUniqueViolation(() =>
      this.signIn(provider, profile),
    );
    if (credentialsRevoked) this.accessCache.invalidate(session.user.id);
    return session;
  }

  private signIn(provider: OAuthProviderName, profile: OAuthProfile): Promise<SignIn> {
    return this.database.transaction(async (tx) => {
      const { user, credentialsRevoked } = await this.accounts.findOrCreate(tx, provider, profile);
      const tokens = await this.sessions.issue(tx, user);
      const plan = await this.planTiers.tierOf(tx, user.id);
      return { session: { ...tokens, user: toUser(user, plan) }, credentialsRevoked };
    });
  }
}
