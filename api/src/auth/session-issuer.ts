import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../common/app-error';
import { CLOCK, type Clock } from '../common/clock';
import { hashToken, newId, newToken } from '../common/ids';
import { ENV, type Env } from '../config/env';
import type { Tx } from '../database/tx';
import { accessDenial } from './access-denial';
import { AccountAccess } from './account-access';
import type { User } from './domain/user-view';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from './interfaces/refresh-token.repository';
import { TOKEN_SIGNER, type TokenSigner } from './interfaces/token-signer';
import {
  USER_REPOSITORY,
  type UserRecord,
  type UserRepository,
} from './interfaces/user.repository';

const millisecondsPerDay = 86_400_000;

export type SessionEnv = Pick<Env, 'ACCESS_TOKEN_TTL_SECONDS' | 'REFRESH_TOKEN_TTL_DAYS'>;

export interface SessionTokens {
  access: string;
  refresh: string;
  refreshId: string;
}

export interface SignedInSession extends SessionTokens {
  user: User;
}

@Injectable()
export class SessionIssuer {
  constructor(
    @Inject(TOKEN_SIGNER) private readonly signer: TokenSigner,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: SessionEnv,
    @Inject(AccountAccess) private readonly access: Pick<AccountAccess, 'restriction'>,
  ) {}

  async assertAllowed(tx: Tx, userId: string): Promise<void> {
    const denial = accessDenial(await this.access.restriction(tx, userId, this.clock.now()));
    if (denial) throw denial;
  }

  async issue(
    tx: Tx,
    user: Pick<UserRecord, 'id' | 'role'>,
    familyId?: string,
  ): Promise<SessionTokens> {
    if (!(await this.users.isOpen(tx, user.id))) {
      throw new UnauthorizedError('unauthenticated', 'Authentication required');
    }
    await this.assertAllowed(tx, user.id);
    const now = this.clock.now();
    const refresh = newToken();
    const refreshId = newId();
    await this.refreshTokens.create(tx, {
      id: refreshId,
      userId: user.id,
      tokenHash: hashToken(refresh),
      familyId: familyId ?? newId(),
      expiresAt: new Date(now.getTime() + this.env.REFRESH_TOKEN_TTL_DAYS * millisecondsPerDay),
    });
    const access = await this.signer.sign(
      { sub: user.id, role: user.role },
      this.env.ACCESS_TOKEN_TTL_SECONDS,
      now,
    );
    return { access, refresh, refreshId };
  }
}
