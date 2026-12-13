import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import {
  OAUTH_IDENTITY_REPOSITORY,
  type OAuthIdentityRepository,
} from './interfaces/oauth-identity.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from './interfaces/refresh-token.repository';
import { USER_REPOSITORY, type UserRepository } from './interfaces/user.repository';

@Injectable()
export class AccountCloser {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(OAUTH_IDENTITY_REPOSITORY) private readonly identities: OAuthIdentityRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async close(tx: Tx, userId: string, at: Date): Promise<void> {
    await this.users.close(tx, userId, {
      email: `closed-${userId}@closed.nortly.invalid`,
      closedAt: at,
    });
    await this.identities.deleteForUser(tx, userId);
    await this.refreshTokens.revokeAllForUser(tx, userId, at);
  }
}
