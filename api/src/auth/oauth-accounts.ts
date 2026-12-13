import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../common/clock';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import {
  OAUTH_IDENTITY_REPOSITORY,
  type OAuthIdentityRepository,
} from './interfaces/oauth-identity.repository';
import type { OAuthProfile, OAuthProviderName } from './interfaces/oauth-provider';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from './interfaces/refresh-token.repository';
import {
  USER_REPOSITORY,
  type UserRecord,
  type UserRepository,
} from './interfaces/user.repository';

export interface OAuthAccount {
  user: UserRecord;
  credentialsRevoked: boolean;
}

@Injectable()
export class OAuthAccounts {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(OAUTH_IDENTITY_REPOSITORY) private readonly identities: OAuthIdentityRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async findOrCreate(
    tx: Tx,
    provider: OAuthProviderName,
    profile: OAuthProfile,
  ): Promise<OAuthAccount> {
    const linkedUserId = await this.identities.findUserId(tx, provider, profile.subject);
    const linked = linkedUserId === null ? null : await this.users.findById(tx, linkedUserId);
    if (linked) return { user: linked, credentialsRevoked: false };
    const existing = await this.users.findByEmail(tx, profile.email);
    if (!existing) return this.createLinked(tx, provider, profile);
    if (await this.identities.existsForUser(tx, existing.id, provider)) {
      return { user: existing, credentialsRevoked: false };
    }
    await this.link(tx, existing.id, provider, profile);
    return this.revokeUnverifiedCredentials(tx, existing);
  }

  private async createLinked(
    tx: Tx,
    provider: OAuthProviderName,
    profile: OAuthProfile,
  ): Promise<OAuthAccount> {
    const user = await this.users.create(tx, {
      id: newId(),
      email: profile.email,
      name: profile.name,
      provider,
    });
    await this.link(tx, user.id, provider, profile);
    return { user, credentialsRevoked: false };
  }

  private link(
    tx: Tx,
    userId: string,
    provider: OAuthProviderName,
    profile: OAuthProfile,
  ): Promise<void> {
    return this.identities.link(tx, { id: newId(), userId, provider, subject: profile.subject });
  }

  private async revokeUnverifiedCredentials(tx: Tx, user: UserRecord): Promise<OAuthAccount> {
    if (user.passwordHash === null) return { user, credentialsRevoked: false };
    const at = this.clock.now();
    await this.users.clearPassword(tx, user.id, at);
    await this.refreshTokens.revokeAllForUser(tx, user.id, at);
    return { user: { ...user, passwordHash: null }, credentialsRevoked: true };
  }
}
